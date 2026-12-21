// =========================================================
// MONOPOLY D+ V2 — DÉS 3D SUR LE PLATEAU, PLEIN ÉCRAN,
// JOUEURS AUTOUR DE LA TABLE, SAUTILLEMENT CASE PAR CASE & BILLETS VOLANTS
// =========================================================
import { createDice3DOverlay, makeRandomDiceThrow } from "./dice3d.js";

const TOKENS = [
  { id: "biscotte", icon: "🥐", name: "Biscotte" },
  { id: "etron",    icon: "💩", name: "Étron Doré" },
  { id: "trail",    icon: "👟", name: "Trail Carbone" },
  { id: "canard",   icon: "🦆", name: "Canard Colvert" },
  { id: "biere",    icon: "🍺", name: "Pinte Fraîche" },
  { id: "chevre",   icon: "🐐", name: "Chèvre D+" },
  { id: "trone",    icon: "🚽", name: "Trône Royal" },
  { id: "raclette", icon: "🧀", name: "Raclette" },
  { id: "twingo",   icon: "🚗", name: "Twingo Tuning" },
  { id: "trex",     icon: "🦖", name: "T-Rex en Slip" }
];
const TOKEN_BY_ID = Object.fromEntries(TOKENS.map((t) => [t.id, t]));

const GROUP_COLORS = {
  brown:  { hex: "#92400e", name: "Marron" },
  cyan:   { hex: "#38bdf8", name: "Bleu Ciel" },
  pink:   { hex: "#ec4899", name: "Rose" },
  orange: { hex: "#f97316", name: "Orange" },
  red:    { hex: "#ef4444", name: "Rouge" },
  yellow: { hex: "#eab308", name: "Jaune" },
  green:  { hex: "#22c55e", name: "Vert" },
  blue:   { hex: "#2563eb", name: "Bleu Foncé" },
  rail:   { hex: "#94a3b8", name: "Ravitos" },
  util:   { hex: "#a855f7", name: "Tech Sport" }
};

// 40 cases classiques (rents = [nu, 1m, 2m, 3m, 4m, 1H, 2H, 3H])
const BOARD = [
  { i: 0,  type: "go",     name: "DÉPART",               short: "DÉPART",       icon: "🏁" },
  { i: 1,  type: "prop",   name: "Impasse Biscotte",     short: "Biscotte",     group: "brown",  price: 60,  build: 50,  hotelBuild: 100, rents: [2, 10, 30, 90, 160, 250, 420, 650] },
  { i: 2,  type: "comm",   name: "Caisse Communauté",    short: "Caisse",       icon: "📦" },
  { i: 3,  type: "prop",   name: "Ruelle du Débutant",   short: "Débutant",     group: "brown",  price: 60,  build: 50,  hotelBuild: 100, rents: [4, 20, 60, 180, 320, 450, 700, 1050] },
  { i: 4,  type: "tax",    name: "Taxe URSSAF",          short: "URSSAF",       icon: "💸", amount: 200 },
  { i: 5,  type: "rail",   name: "Ravito Soupe",         short: "Rav. Soupe",   icon: "🍲", group: "rail", price: 200 },
  { i: 6,  type: "prop",   name: "Sentier des Boueux",   short: "Boueux",       group: "cyan",   price: 100, build: 50,  hotelBuild: 100, rents: [6, 30, 90, 270, 400, 550, 850, 1250] },
  { i: 7,  type: "chance", name: "Chance",               short: "Chance",       icon: "❓" },
  { i: 8,  type: "prop",   name: "Coteau d'Aiguefonde",  short: "Aiguefonde",   group: "cyan",   price: 100, build: 50,  hotelBuild: 100, rents: [6, 30, 90, 270, 400, 550, 850, 1250] },
  { i: 9,  type: "prop",   name: "Rue de Mazamet",       short: "Mazamet",      group: "cyan",   price: 120, build: 50,  hotelBuild: 100, rents: [8, 40, 100, 300, 450, 600, 920, 1350] },

  { i: 10, type: "jail",   name: "PRISON / VISITE",      short: "PRISON",       icon: "⛓️" },
  { i: 11, type: "prop",   name: "Avenue de Castres",    short: "Castres",      group: "pink",   price: 140, build: 100, hotelBuild: 150, rents: [10, 50, 150, 450, 625, 750, 1150, 1650] },
  { i: 12, type: "util",   name: "Compagnie Garmin",     short: "Garmin",       icon: "⌚", group: "util", price: 150 },
  { i: 13, type: "prop",   name: "Place d'Albi",         short: "Albi",         group: "pink",   price: 140, build: 100, hotelBuild: 150, rents: [10, 50, 150, 450, 625, 750, 1150, 1650] },
  { i: 14, type: "prop",   name: "Salle de Muscu",       short: "Muscu",        group: "pink",   price: 160, build: 100, hotelBuild: 150, rents: [12, 60, 180, 500, 700, 900, 1350, 1900] },
  { i: 15, type: "rail",   name: "Ravito Bière",         short: "Rav. Bière",   icon: "🍺", group: "rail", price: 200 },
  { i: 16, type: "prop",   name: "Village d'Hautpoul",   short: "Hautpoul",     group: "orange", price: 180, build: 100, hotelBuild: 150, rents: [14, 70, 200, 550, 750, 950, 1450, 2050] },
  { i: 17, type: "comm",   name: "Caisse Communauté",    short: "Caisse",       icon: "📦" },
  { i: 18, type: "prop",   name: "La Passerelle",        short: "Passerelle",   group: "orange", price: 180, build: 100, hotelBuild: 150, rents: [14, 70, 200, 550, 750, 950, 1450, 2050] },
  { i: 19, type: "prop",   name: "La Gachale",           short: "La Gachale",   group: "orange", price: 200, build: 100, hotelBuild: 150, rents: [16, 80, 220, 600, 800, 1000, 1550, 2200] },

  { i: 20, type: "park",   name: "PARC GRATUIT",         short: "CAGNOTTE",     icon: "🅿️" },
  { i: 21, type: "prop",   name: "Croix de Prat",        short: "Croix Prat",   group: "red",    price: 220, build: 150, hotelBuild: 200, rents: [18, 90, 250, 700, 875, 1050, 1650, 2350] },
  { i: 22, type: "chance", name: "Chance",               short: "Chance",       icon: "❓" },
  { i: 23, type: "prop",   name: "Roc de Peyremaux",     short: "Peyremaux",    group: "red",    price: 220, build: 150, hotelBuild: 200, rents: [18, 90, 250, 700, 875, 1050, 1650, 2350] },
  { i: 24, type: "prop",   name: "Montagne Noire",       short: "Mont. Noire",  group: "red",    price: 240, build: 150, hotelBuild: 200, rents: [20, 100, 300, 750, 925, 1100, 1750, 2500] },
  { i: 25, type: "rail",   name: "Ravito Gel",           short: "Rav. Gel",     icon: "⚡", group: "rail", price: 200 },
  { i: 26, type: "prop",   name: "Rambla Barcelone",     short: "Barcelone",    group: "yellow", price: 260, build: 150, hotelBuild: 200, rents: [22, 110, 330, 800, 975, 1150, 1850, 2650] },
  { i: 27, type: "prop",   name: "Cursa dels Nassos",    short: "Nassos 10k",   group: "yellow", price: 260, build: 150, hotelBuild: 200, rents: [22, 110, 330, 800, 975, 1150, 1850, 2650] },
  { i: 28, type: "util",   name: "Serveur Strava",       short: "Strava",       icon: "📱", group: "util", price: 150 },
  { i: 29, type: "prop",   name: "Chalet de l'Oisans",   short: "Oisans",       group: "yellow", price: 280, build: 150, hotelBuild: 200, rents: [24, 120, 360, 850, 1025, 1200, 1950, 2800] },

  { i: 30, type: "gojail", name: "ALLEZ EN PRISON",      short: "PRISON !",     icon: "🚔" },
  { i: 31, type: "prop",   name: "Refuge DeepTalk",      short: "DeepTalk",     group: "green",  price: 300, build: 200, hotelBuild: 300, rents: [26, 130, 390, 900, 1100, 1275, 2050, 3000] },
  { i: 32, type: "prop",   name: "Arène Smash 2D",       short: "Smash 2D",     group: "green",  price: 300, build: 200, hotelBuild: 300, rents: [26, 130, 390, 900, 1100, 1275, 2050, 3000] },
  { i: 33, type: "comm",   name: "Caisse Communauté",    short: "Caisse",       icon: "📦" },
  { i: 34, type: "prop",   name: "Forêt Bow Royale",     short: "Bow Royale",   group: "green",  price: 320, build: 200, hotelBuild: 300, rents: [28, 150, 450, 1000, 1200, 1400, 2250, 3300] },
  { i: 35, type: "rail",   name: "Ravito Raclette",      short: "Rav. Racl.",   icon: "🧀", group: "rail", price: 200 },
  { i: 36, type: "chance", name: "Chance",               short: "Chance",       icon: "❓" },
  { i: 37, type: "prop",   name: "Auris-en-Oisans",      short: "Auris",        group: "blue",   price: 350, build: 200, hotelBuild: 300, rents: [35, 175, 500, 1100, 1300, 1500, 2500, 3800] },
  { i: 38, type: "tax",    name: "Taxe Plaques Carbone", short: "Carbone",      icon: "💎", amount: 150 },
  { i: 39, type: "prop",   name: "Sommet Pic de Nore",   short: "Pic de Nore",  group: "blue",   price: 400, build: 200, hotelBuild: 300, rents: [50, 200, 600, 1400, 1700, 2000, 3400, 5000] }
];

const GROUP_MEMBERS = {};
BOARD.forEach((sq) => {
  if (!sq.group) return;
  if (!GROUP_MEMBERS[sq.group]) GROUP_MEMBERS[sq.group] = [];
  GROUP_MEMBERS[sq.group].push(sq.i);
});

const CHANCE_CARDS = [
  { text: "Tu fonces jusqu'au Sommet du Pic de Nore !", kind: "move_to", pos: 39 },
  { text: "Retour à la case DÉPART ! Empoche 200 € de prime de fraîcheur.", kind: "move_to", pos: 0 },
  { text: "Contrôle antidopage positif à la raclette : file direct en Prison sans passer par Départ !", kind: "jail" },
  { text: "Tu recules de 3 cases parce que tu as oublié tes bâtons au ravito.", kind: "move_rel", delta: -3 },
  { text: "Sprint vers le Ravito le plus proche !", kind: "nearest_rail" },
  { text: "Tu trouves une Carte « Sortie de Prison Gratuite » dans ta poche ! (Conservée en main)", kind: "jail_card" },
  { text: "Excès de vitesse en Twingo sur la route de Mazamet : 100 € dans la cagnotte !", kind: "pay_pot", amount: 100 },
  { text: "Tu revends un vieux Bitcoin oublié sur une clé USB : +250 € !", kind: "gain", amount: 250 },
  { text: "Biscotte perdue en fin de soirée : tournée générale — paie 50 € à chaque joueur !", kind: "pay_all", amount: 50 },
  { text: "Tu gagnes un KOM Strava : la banque te sponsorise +150 € !", kind: "gain", amount: 150 },
  { text: "Impôt foncier sur tes chalets : 35 € par maison et 110 € par hôtel dans la cagnotte !", kind: "repairs", house: 35, hotel: 110 },
  { text: "Direction La Passerelle ! Si tu passes par Départ, +200 €.", kind: "move_to", pos: 18 }
];

const COMM_CARDS = [
  { text: "Tu vends tes vieilles chaussures de trail trouées sur Vinted à un collectionneur louche : +150 € !", kind: "gain", amount: 150 },
  { text: "Erreur bancaire en ta faveur (chut) : +200 € !", kind: "gain", amount: 200 },
  { text: "Crampe au mollet en plein 10 km : ostéo d'urgence, 120 € dans la cagnotte.", kind: "pay_pot", amount: 120 },
  { text: "Tournée de bières au sommet : chaque joueur te paie 50 € !", kind: "collect_all", amount: 50 },
  { text: "Ton pote a oublié d'arrêter sa Garmin en voiture : amende Strava de 100 € dans la cagnotte.", kind: "pay_pot", amount: 100 },
  { text: "Tu obtiens une Carte « Sortie de Prison Gratuite » ! (Conservée en main)", kind: "jail_card" },
  { text: "Facture de chauffage du Chalet : 75 € dans la cagnotte.", kind: "pay_pot", amount: 75 },
  { text: "Prime de record personnel : +100 € !", kind: "gain", amount: 100 },
  { text: "Ravalement de façade : paie 25 € par maison et 90 € par hôtel dans la cagnotte !", kind: "repairs", house: 25, hotel: 90 },
  { text: "Arrestation pour blague trop limite en vocal : direction la Prison !", kind: "jail" },
  { text: "Tu retrouves un billet de 100 € dans un vieux short de course : +100 € !", kind: "gain", amount: 100 },
  { text: "Pari sportif improbable passé à la 94ᵉ minute : +180 € !", kind: "gain", amount: 180 }
];

const BOT_PROFILES = [
  { name: "Bot_Picsou",  color: "#facc15", token: "etron" },
  { name: "Bot_Kilian",  color: "#38bdf8", token: "trail" },
  { name: "Bot_Bernard", color: "#ec4899", token: "trone" }
];

const DICE_PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]]
};

function fmtEur(n) {
  return `${Math.round(n || 0).toLocaleString("fr-FR")} €`;
}

function posToGrid(idx) {
  if (idx === 0) return { r: 11, c: 11, side: "corner" };
  if (idx >= 1 && idx <= 9) return { r: 11, c: 11 - idx, side: "bottom" };
  if (idx === 10) return { r: 11, c: 1, side: "corner" };
  if (idx >= 11 && idx <= 19) return { r: 11 - (idx - 10), c: 1, side: "left" };
  if (idx === 20) return { r: 1, c: 1, side: "corner" };
  if (idx >= 21 && idx <= 29) return { r: 1, c: 1 + (idx - 20), side: "top" };
  if (idx === 30) return { r: 1, c: 11, side: "corner" };
  return { r: 1 + (idx - 30), c: 11, side: "right" };
}

function miniDiceSVG(val) {
  const pts = DICE_PIPS[val] || DICE_PIPS[1];
  return `
    <svg viewBox="0 0 100 100" class="mp-mini-die">
      <rect x="6" y="6" width="88" height="88" rx="18" fill="#f8fafc" stroke="#cbd5e1" stroke-width="5"/>
      ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10.5" fill="${val === 6 ? "#ef4444" : "#0f172a"}"/>`).join("")}
    </svg>
  `;
}

function levelBadge(lvl) {
  if (!lvl || lvl <= 0) return "";
  if (lvl <= 4) return "🏠".repeat(lvl);
  return "🏨".repeat(lvl - 4);
}

function levelLabel(lvl) {
  if (!lvl || lvl <= 0) return "Terrain nu";
  if (lvl <= 4) return `${lvl} Maison${lvl > 1 ? "s" : ""}`;
  const h = lvl - 4;
  return `${h} Hôtel${h > 1 ? "s" : ""}`;
}

function nextBuildCost(sq, curLvl) {
  if (!sq || sq.type !== "prop") return 0;
  return curLvl >= 5 ? (sq.hotelBuild || sq.build) : sq.build;
}

// Répartit les joueurs dans le sens horaire autour de la table (toi toujours en bas !)
function computeTableSeats(order, myId) {
  const list = [...(order || [])];
  if (list.length === 0) return { top: [], right: [], bottom: [], left: [] };
  const myIdx = list.indexOf(myId);
  const rot = myIdx > 0 ? [...list.slice(myIdx), ...list.slice(0, myIdx)] : list;
  const n = rot.length;

  if (n === 1) return { bottom: [rot[0]], left: [], top: [], right: [] };
  if (n === 2) return { bottom: [rot[0]], left: [], top: [rot[1]], right: [] };
  if (n === 3) return { bottom: [rot[0]], left: [rot[1]], top: [], right: [rot[2]] };
  if (n === 4) return { bottom: [rot[0]], left: [rot[1]], top: [rot[2]], right: [rot[3]] };
  if (n === 5) return { bottom: [rot[0]], left: [rot[1]], top: [rot[2], rot[3]], right: [rot[4]] };
  if (n === 6) return { bottom: [rot[0]], left: [rot[2], rot[1]], top: [rot[3]], right: [rot[4], rot[5]] };
  if (n === 7) return { bottom: [rot[0]], left: [rot[2], rot[1]], top: [rot[3], rot[4]], right: [rot[5], rot[6]] };
  return { bottom: [rot[1], rot[0]], left: [rot[3], rot[2]], top: [rot[4], rot[5]], right: [rot[6], rot[7]] };
}

// --- BRUITAGES WEB AUDIO ---
function createMonoAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const beep = (f1, f2, dur, type = "triangle", vol = 0.16, delay = 0) => {
    const a = ensure(); if (!a) return;
    const now = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), now + dur);
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  return {
    hop: (stepIdx = 0) => beep(280 + (stepIdx % 6) * 28, 390 + (stepIdx % 6) * 28, 0.065, "sine", 0.12),
    buy: () => { beep(523, 659, 0.1, "triangle", 0.16, 0); beep(784, 1046, 0.15, "triangle", 0.16, 0.08); },
    cash: () => { beep(880, 1175, 0.09, "sine", 0.15, 0); beep(1175, 1318, 0.12, "sine", 0.15, 0.08); },
    heist: () => {
      beep(660, 440, 0.18, "sawtooth", 0.2, 0);
      beep(440, 220, 0.26, "sawtooth", 0.22, 0.18);
      beep(196, 110, 0.36, "sawtooth", 0.22, 0.42);
    },
    jackpot: () => [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => beep(f, f, 0.18, "triangle", 0.17, i * 0.07)),
    jail: () => { beep(240, 120, 0.2, "sawtooth", 0.2, 0); beep(180, 90, 0.3, "square", 0.18, 0.18); },
    build: () => { beep(340, 520, 0.08, "triangle", 0.15, 0); beep(520, 740, 0.12, "triangle", 0.15, 0.08); },
    bankrupt: () => [330, 311, 293, 277].forEach((f, i) => beep(f, f * 0.9, i === 3 ? 0.5 : 0.22, "sawtooth", 0.17, i * 0.22)),
    win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => beep(f, f, 0.25, "triangle", 0.18, i * 0.1))
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createMonoAudio();
  const dice3d = createDice3DOverlay();

  let latestState = null;
  let publishedMatchId = null;

  // Config Lobby Hôte
  let cfgStartCash = 1500;
  let cfgStartPot = 200;
  let cfgBots = 0;

  // UI & Animations locales
  let inspectSqIdx = null;
  let manageOpen = false;
  let tradeOpen = false;
  let tradeDraft = { toId: "", giveProps: [], askProps: [], giveCash: 0, askCash: 0 };

  let lastMoveAnimId = null;
  let lastTransferBatchId = null;
  let visualPosOverrides = {}; // { [pid]: sqIdx } pendant le sautillement case par case
  let hopAnimRunning = false;
  let hopTimer = null;
  let queuedTransfers = null;
  let transferFlashUntil = 0;
  let botTimer = null;
  let staleThrowTimer = null;

  function avatarHTML(p, size = 26) {
    if (!p) return "";
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#38bdf8";
    if (!src) {
      return `<span style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${col};background:${col}33;display:inline-flex;align-items:center;justify-content:center;font-size:0.62rem;font-weight:900;flex-shrink:0;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${col};object-fit:cover;background:#090b14;flex-shrink:0;" />`;
  }

  container.innerHTML = `
    <style>
      .mp-shell {
        position: relative; width: 100%; display: flex; flex-direction: column; gap: 10px;
      }
      .mp-shell:fullscreen {
        background: #060913; padding: 8px 12px; height: 100vh; overflow-y: auto;
      }
      .mp-shell:fullscreen .mp-board-wrap {
        max-width: min(69vh, 62vw);
      }
      .mp-shell:fullscreen .mp-table-grid.no-sides .mp-board-wrap {
        max-width: min(71vh, 88vw);
      }

      #mp-root { display: flex; flex-direction: column; gap: 10px; width: 100%; }
      .mp-card { display: flex; flex-direction: column; gap: 10px; }
      .mp-row { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
      .mp-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

      .mp-info-btn {
        width: 32px; height: 32px; border-radius: 50%; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 0.95rem; font-family: Georgia, serif;
        background: rgba(56, 189, 248, 0.16); border: 2px solid #38bdf8; color: #ffffff;
        cursor: pointer; transition: 0.14s;
      }
      .mp-info-btn:hover { background: #38bdf8; color: #090b14; transform: scale(1.06); }

      /* LOBBY PIONS */
      .mp-token-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(124px, 1fr)); gap: 8px; }
      .mp-token-btn {
        padding: 10px 8px; border-radius: 12px; text-align: center; cursor: pointer;
        background: rgba(10, 14, 26, 0.94); border: 2px solid rgba(255,255,255,0.14);
        color: #f8fafc; display: flex; flex-direction: column; align-items: center; gap: 3px; transition: 0.13s;
      }
      .mp-token-btn:hover:not(:disabled) { border-color: #facc15; transform: translateY(-2px); }
      .mp-token-btn.mine { border-color: #22c55e; background: rgba(34, 197, 94, 0.22); box-shadow: 0 0 16px rgba(34, 197, 94, 0.3); }
      .mp-token-btn.taken { opacity: 0.45; cursor: not-allowed; }
      .mp-token-icon { font-size: 1.85rem; line-height: 1; }

      .mp-chip {
        padding: 5px 10px; border-radius: 8px; font-size: 0.77rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .mp-chip.active { border-color: #facc15; background: rgba(250, 204, 21, 0.22); color: #ffffff; }

      /* BANDEAU ORDRE DE PASSAGE DU TOUR */
      .mp-order-bar {
        display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px;
        padding: 6px 10px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.92); border: 1px solid rgba(255,255,255,0.12);
      }
      .mp-order-pill {
        display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 99px;
        background: rgba(255,255,255,0.05); border: 1.5px solid rgba(255,255,255,0.14);
        font-size: 0.76rem; font-weight: 800; color: #cbd5e1; transition: 0.16s;
      }
      .mp-order-pill.cur {
        border-color: #facc15; background: rgba(250, 204, 21, 0.22); color: #ffffff;
        box-shadow: 0 0 14px rgba(250, 204, 21, 0.45); transform: scale(1.06);
      }
      .mp-order-pill.dead { opacity: 0.38; text-decoration: line-through; }
      .mp-order-arrow { color: #64748b; font-size: 0.75rem; font-weight: 900; }

      /* === TABLE DE JEU : JOUEURS TOUT AUTOUR DU PLATEAU === */
      .mp-table-grid {
        display: grid;
        grid-template-columns: minmax(195px, 235px) minmax(420px, 650px) minmax(195px, 235px);
        grid-template-rows: auto auto auto;
        gap: 10px;
        justify-content: center;
        align-items: center;
      }
      .mp-table-grid.no-sides {
        grid-template-columns: minmax(0, 680px);
      }
      .mp-seat-top {
        grid-row: 1; grid-column: 1 / -1;
        display: flex; justify-content: center; align-items: stretch; gap: 10px; flex-wrap: wrap;
      }
      .mp-seat-left {
        grid-row: 2; grid-column: 1;
        display: flex; flex-direction: column; justify-content: center; gap: 10px;
      }
      .mp-board-cell {
        grid-row: 2; grid-column: 2;
        display: flex; justify-content: center; align-items: center; width: 100%;
      }
      .mp-table-grid.no-sides .mp-board-cell { grid-column: 1; }
      .mp-seat-right {
        grid-row: 2; grid-column: 3;
        display: flex; flex-direction: column; justify-content: center; gap: 10px;
      }
      .mp-seat-bottom {
        grid-row: 3; grid-column: 1 / -1;
        display: flex; justify-content: center; align-items: stretch; gap: 10px; flex-wrap: wrap;
      }
      .mp-seat-top .mp-pcard, .mp-seat-bottom .mp-pcard {
        flex: 0 1 310px; max-width: 340px; width: 100%;
      }

      @media (max-width: 980px) {
        .mp-table-grid {
          grid-template-columns: 1fr !important;
        }
        .mp-seat-top, .mp-seat-left, .mp-seat-right, .mp-seat-bottom, .mp-board-cell {
          grid-column: 1 !important; grid-row: auto !important;
        }
        .mp-seat-left, .mp-seat-right { flex-direction: row; flex-wrap: wrap; }
        .mp-seat-left .mp-pcard, .mp-seat-right .mp-pcard { flex: 1 1 220px; }
      }

      /* PLATEAU 11x11 */
      .mp-board-wrap {
        position: relative;
        width: 100%; max-width: 650px; aspect-ratio: 1 / 1;
        display: grid;
        grid-template-columns: 1.35fr repeat(9, 1fr) 1.35fr;
        grid-template-rows: 1.35fr repeat(9, 1fr) 1.35fr;
        background: #0d1322;
        border: 3px solid #ffb703;
        border-radius: 14px;
        overflow: hidden;
        box-shadow: 0 14px 40px rgba(0,0,0,0.62);
        user-select: none;
      }
      .mp-board-wrap.shake { animation: mpShake 0.45s ease; }
      @keyframes mpShake {
        0%,100% { transform: translate(0,0); }
        20% { transform: translate(-6px, 3px); }
        40% { transform: translate(6px, -4px); }
        60% { transform: translate(-4px, -3px); }
        80% { transform: translate(4px, 3px); }
      }

      /* CASES */
      .mp-sq {
        position: relative;
        background: #172033;
        border: 1px solid rgba(255,255,255,0.13);
        display: flex; flex-direction: column; justify-content: space-between; align-items: center;
        padding: 2px; overflow: hidden; cursor: pointer; text-align: center;
        transition: background 0.12s, box-shadow 0.15s;
      }
      .mp-sq:hover { background: #23304b; z-index: 3; }
      .mp-sq.corner { background: #1e293b; justify-content: center; gap: 2px; }
      .mp-sq.mortgaged { filter: grayscale(0.75); opacity: 0.72; }
      .mp-sq.active-pos {
        box-shadow: inset 0 0 0 2.5px #facc15, inset 0 0 16px rgba(250, 204, 21, 0.35);
        z-index: 4;
      }

      .mp-band {
        width: 100%; height: 22%; min-height: 9px;
        display: flex; align-items: center; justify-content: center; gap: 1px;
        font-size: clamp(0.42rem, 0.85vw, 0.68rem); line-height: 1;
        border-bottom: 1px solid rgba(0,0,0,0.45);
      }
      .mp-sq-name {
        font-size: clamp(0.42rem, 0.72vw, 0.62rem); font-weight: 800; color: #f8fafc;
        line-height: 1.06; padding: 0 1px; word-break: break-word;
      }
      .mp-sq-price {
        font-size: clamp(0.4rem, 0.68vw, 0.58rem); font-weight: 900; color: #cbd5e1;
      }
      .mp-owner-dot {
        position: absolute; bottom: 2px; right: 2px;
        width: 8px; height: 8px; border-radius: 50%; border: 1.5px solid #ffffff;
        box-shadow: 0 0 5px #000;
      }
      .mp-sq-tokens {
        position: absolute; inset: 0; pointer-events: none;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1px;
        padding: 3px;
      }
      .mp-board-tok {
        font-size: clamp(0.84rem, 1.65vw, 1.32rem); line-height: 1;
        filter: drop-shadow(0 2px 3px rgba(0,0,0,0.95));
        background: rgba(9, 11, 20, 0.68); border-radius: 50%; padding: 2px;
        border: 2px solid var(--ptc, #fff);
        transition: transform 0.14s ease;
      }
      .mp-board-tok.cur {
        border-color: #facc15;
        background: radial-gradient(circle, rgba(250, 204, 21, 0.45), rgba(9, 11, 20, 0.88));
        box-shadow: 0 0 14px #facc15, 0 0 6px var(--ptc, #fff);
        animation: mpCurToken 0.72s ease-in-out infinite alternate;
        z-index: 6;
      }
      .mp-board-tok.hopping {
        animation: mpHop 0.18s cubic-bezier(0.22, 1, 0.36, 1) !important;
      }
      @keyframes mpCurToken {
        from { transform: translateY(0) scale(1.12); }
        to   { transform: translateY(-4px) scale(1.24); }
      }
      @keyframes mpHop {
        0%   { transform: translateY(0) scale(1.1); }
        45%  { transform: translateY(-14px) scale(1.38); }
        100% { transform: translateY(0) scale(1.15); }
      }

      /* CENTRE DU PLATEAU (BANQUE + CAGNOTTE + LAST ROLL + TRANSFER + ACTIONS) */
      .mp-center {
        grid-row: 2 / 11; grid-column: 2 / 11;
        background: radial-gradient(circle at center, #132238 0%, #09101d 100%);
        padding: clamp(7px, 1.2vw, 14px);
        display: flex; flex-direction: column; justify-content: space-between; align-items: center;
        gap: 6px; overflow-y: auto; position: relative;
      }

      .mp-center-top {
        display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; width: 100%;
      }
      .mp-bank-anchor {
        display: inline-flex; align-items: center; gap: 5px; padding: 5px 11px; border-radius: 99px;
        background: rgba(56, 189, 248, 0.14); border: 1.5px solid #38bdf8;
        font-size: 0.74rem; font-weight: 900; color: #bae6fd;
      }
      .mp-pot-box {
        display: inline-flex; align-items: center; gap: 7px; padding: 5px 13px; border-radius: 99px;
        background: linear-gradient(135deg, rgba(250, 204, 21, 0.2), rgba(249, 115, 22, 0.18));
        border: 1.5px solid #facc15;
        box-shadow: 0 0 18px rgba(250, 204, 21, 0.22);
      }
      .mp-pot-val { font-size: clamp(0.9rem, 1.8vw, 1.25rem); font-weight: 900; color: #facc15; font-family: ui-monospace, monospace; }

      .mp-transfer-box {
        width: 100%; padding: 7px 10px; border-radius: 11px; text-align: center;
        background: rgba(15, 23, 42, 0.9); border: 1.5px solid rgba(56, 189, 248, 0.42);
      }
      .mp-transfer-box.heavy { border-color: #f97316; background: rgba(249, 115, 22, 0.18); }
      .mp-transfer-box.heist {
        border: 2px solid #ef4444;
        background: linear-gradient(135deg, rgba(220, 38, 38, 0.34), rgba(249, 115, 22, 0.28));
        box-shadow: 0 0 26px rgba(239, 68, 68, 0.65);
        animation: mpPop 0.36s ease-out;
      }
      .mp-transfer-box.jackpot {
        border: 2px solid #22c55e;
        background: linear-gradient(135deg, rgba(34, 197, 94, 0.28), rgba(250, 204, 21, 0.24));
        box-shadow: 0 0 26px rgba(34, 197, 94, 0.55);
      }
      @keyframes mpPop { from { transform: scale(1.08); } to { transform: scale(1); } }
      .mp-transfer-flow {
        display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap;
        font-weight: 900; font-size: clamp(0.76rem, 1.25vw, 0.94rem);
      }
      .mp-transfer-amt {
        font-family: ui-monospace, monospace; font-size: clamp(0.88rem, 1.6vw, 1.16rem);
        padding: 1px 8px; border-radius: 7px; background: rgba(0,0,0,0.48); color: #facc15;
      }

      .mp-mini-dice-row {
        display: flex; align-items: center; justify-content: center; gap: 8px;
      }
      .mp-mini-die { width: clamp(32px, 4.4vw, 44px); height: clamp(32px, 4.4vw, 44px); }

      .mp-turn-banner {
        width: 100%; padding: 9px 11px; border-radius: 12px; text-align: center;
        background: rgba(8, 12, 24, 0.94); border: 1.5px solid var(--tc, #38bdf8);
        display: flex; flex-direction: column; gap: 7px; align-items: center;
      }

      .mp-card-drawn {
        width: 100%; padding: 7px 10px; border-radius: 10px; font-size: 0.76rem; font-weight: 800;
        background: rgba(250, 204, 21, 0.14); border: 1.5px solid #facc15; color: #fef08a;
        text-align: center;
      }

      .mp-mini-log {
        width: 100%; max-height: 62px; overflow-y: auto;
        font-size: 0.68rem; color: #94a3b8; text-align: left;
        background: rgba(4, 7, 15, 0.72); border-radius: 8px; padding: 5px 7px;
        display: flex; flex-direction: column; gap: 2px;
      }

      /* CARTES JOUEURS AUTOUR DE LA TABLE */
      .mp-pcard {
        position: relative;
        background: rgba(10, 14, 26, 0.95); border: 2px solid rgba(255,255,255,0.12);
        border-top: 4px solid var(--pc); border-radius: 13px; padding: 9px 10px;
        display: flex; flex-direction: column; gap: 6px; transition: 0.16s;
      }
      .mp-pcard.cur {
        border-color: #facc15;
        background: linear-gradient(160deg, rgba(250, 204, 21, 0.15), rgba(10, 14, 26, 0.96));
        box-shadow: 0 0 22px rgba(250, 204, 21, 0.34), inset 0 0 0 1px rgba(250, 204, 21, 0.4);
      }
      .mp-pcard.bankrupt { opacity: 0.4; filter: grayscale(0.9); }
      .mp-pcard.cash-flash-gain { animation: mpGainFlash 0.65s ease; }
      .mp-pcard.cash-flash-loss { animation: mpLossFlash 0.65s ease; }
      @keyframes mpGainFlash { 0%,100% {} 35% { box-shadow: 0 0 28px rgba(34, 197, 94, 0.85); border-color: #22c55e; } }
      @keyframes mpLossFlash { 0%,100% {} 35% { box-shadow: 0 0 28px rgba(239, 68, 68, 0.85); border-color: #ef4444; } }

      .mp-pcard-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
      .mp-pcard-cash {
        font-family: ui-monospace, monospace; font-size: 1rem; font-weight: 900; color: #4ade80;
      }
      .mp-pcard-cash.low { color: #ef4444; }
      .mp-turn-tag {
        font-size: 0.64rem; font-weight: 900; padding: 1px 6px; border-radius: 99px;
        background: #facc15; color: #090b14; letter-spacing: 0.4px;
      }
      .mp-seat-num {
        font-size: 0.66rem; font-weight: 900; padding: 1px 5px; border-radius: 5px;
        background: rgba(255,255,255,0.1); color: #cbd5e1;
      }
      .mp-hand-meta {
        display: flex; gap: 5px; flex-wrap: wrap; align-items: center; font-size: 0.7rem; color: #cbd5e1; font-weight: 800;
      }
      .mp-mini-cards { display: flex; flex-wrap: wrap; gap: 3px; }
      .mp-prop-pill {
        display: inline-flex; align-items: center; gap: 2px;
        padding: 2px 5px; border-radius: 5px; font-size: 0.64rem; font-weight: 800;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16);
        border-top: 3px solid var(--gc); color: #f8fafc; cursor: pointer;
      }
      .mp-prop-pill:hover { border-color: #ffffff; }
      .mp-prop-pill.mort { opacity: 0.48; text-decoration: line-through; }

      /* === COUCHE FX BILLETS VOLANTS & POPUPS +/-€ === */
      #mp-fx-layer {
        position: fixed; inset: 0; pointer-events: none; z-index: 1150; overflow: hidden;
      }
      .mp-shell:fullscreen #mp-fx-layer { position: absolute; }
      .mp-fly-bill {
        position: absolute; font-size: 1.55rem; line-height: 1;
        filter: drop-shadow(0 4px 8px rgba(0,0,0,0.65));
        will-change: transform, opacity;
      }
      .mp-fly-amt {
        position: absolute; padding: 4px 12px; border-radius: 99px;
        background: rgba(8, 12, 24, 0.94); border: 2px solid #facc15;
        color: #facc15; font-family: ui-monospace, monospace; font-weight: 900; font-size: 1rem;
        white-space: nowrap; box-shadow: 0 6px 20px rgba(0,0,0,0.7);
        will-change: transform, opacity;
      }
      .mp-fly-amt.heist {
        border-color: #ef4444; background: linear-gradient(135deg, #b91c1c, #ea580c);
        color: #ffffff; font-size: 1.2rem; box-shadow: 0 0 28px rgba(239, 68, 68, 0.85);
      }
      .mp-delta-pop {
        position: absolute; font-family: ui-monospace, monospace; font-weight: 900; font-size: 1.1rem;
        text-shadow: 0 2px 8px #000; white-space: nowrap;
        animation: mpDeltaFloat 1.25s ease-out forwards;
      }
      @keyframes mpDeltaFloat {
        0%   { opacity: 0; transform: translate(-50%, 6px) scale(0.8); }
        18%  { opacity: 1; transform: translate(-50%, -6px) scale(1.12); }
        100% { opacity: 0; transform: translate(-50%, -44px) scale(0.98); }
      }

      /* MODALES (DANS .mp-shell POUR MARCHER EN PLEIN ÉCRAN !) */
      .mp-modal-bg {
        position: fixed; inset: 0; z-index: 1250;
        background: rgba(4, 7, 16, 0.84); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .mp-shell:fullscreen .mp-modal-bg { position: absolute; }
      .mp-modal-bg.hidden { display: none; }
      .mp-modal-box {
        width: 100%; max-width: 580px; max-height: 88vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 11px;
      }
      .mp-deed-head {
        padding: 12px; border-radius: 11px; text-align: center;
        background: var(--gc, #334155); color: #ffffff; text-shadow: 0 1px 4px rgba(0,0,0,0.7);
      }
      .mp-rent-table { display: flex; flex-direction: column; gap: 4px; font-size: 0.83rem; }
      .mp-rent-row {
        display: flex; justify-content: space-between; padding: 4px 8px; border-radius: 6px;
        background: rgba(255,255,255,0.04);
      }
      .mp-rent-row.cur { background: rgba(250, 204, 21, 0.22); border: 1px solid #facc15; font-weight: 900; color: #fef08a; }
      .mp-rule-item {
        padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.04);
        border-left: 3px solid var(--rc, #38bdf8); font-size: 0.83rem; color: #e2e8f0; line-height: 1.42;
      }
      .mp-rule-item strong { display: block; color: var(--rc, #38bdf8); margin-bottom: 3px; font-size: 0.89rem; }
    </style>

    <div id="mp-shell" class="mp-shell">
      <div id="mp-root"></div>
      <div id="mp-fx-layer"></div>

      <!-- MODALE ℹ️ RÈGLES -->
      <div id="mp-rules-modal" class="mp-modal-bg hidden">
        <div class="card mp-modal-box">
          <div class="mp-topbar">
            <h3 style="margin:0;color:#facc15;">ℹ️ Règles — Monopoly D+</h3>
            <button type="button" id="mp-rules-close" class="btn-ghost btn-mini">✕ Fermer</button>
          </div>
          <div class="mp-rule-item" style="--rc:#22c55e;">
            <strong>🎲 1. Lancer 3D façon Pokéball & Doubles</strong>
            Attrape les 2 dés directement sur le plateau, fais des cercles pour mettre de l'effet 🌀 et balance-les ! Passer par <strong>Départ</strong> = <strong>+200 €</strong> (<strong>+300 €</strong> pile dessus). Un <strong>Double</strong> fait rejouer — <strong>3 doubles d'affilée = Prison</strong>.
          </div>
          <div class="mp-rule-item" style="--rc:#f97316;">
            <strong>🏨 2. Maisons (1 à 4) puis Hôtels (1 à 3 !)</strong>
            Possède toute une couleur pour doubler le loyer nu et construire uniformément : <strong>1 → 4 Maisons (🏠)</strong>, puis <strong>1 → 3 Hôtels (🏨🏨🏨)</strong> (jusqu'à <strong>5 000 €</strong> sur le Pic de Nore !).
          </div>
          <div class="mp-rule-item" style="--rc:#facc15;">
            <strong>💰 3. La Cagnotte au milieu (Parc Gratuit)</strong>
            Toutes les taxes (URSSAF, Carbone), cautions et amendes vont dans la <strong>Cagnotte au centre</strong>. Tomber sur <strong>🅿️ Parc Gratuit</strong> rafle 100 % du pactole !
          </div>
          <div class="mp-rule-item" style="--rc:#ef4444;">
            <strong>⛓️ 4. Prison</strong>
            Sortie via caution <strong>50 €</strong> (vers la cagnotte), carte <strong>🔑 Sortie de Prison</strong> ou <strong>Double</strong> en 3 essais.
          </div>
          <div class="mp-rule-item" style="--rc:#c084fc;">
            <strong>🤝 5. Échanges, Hypothèque & Faillite</strong>
            Propose des échanges (terrains + cash) pendant ton tour. En cas de dette, vends des bâtiments (50 %) ou hypothèque des terrains (50 %), sinon <strong>💀 Faillite</strong>.
          </div>
        </div>
      </div>

      <!-- MODALE DYNAMIQUE (CASE / CONSTRUIRE / ÉCHANGE) -->
      <div id="mp-dyn-modal" class="mp-modal-bg hidden">
        <div id="mp-dyn-box" class="card mp-modal-box"></div>
      </div>
    </div>
  `;

  const shellEl = container.querySelector("#mp-shell");
  const root = container.querySelector("#mp-root");
  const fxLayer = container.querySelector("#mp-fx-layer");
  const rulesModal = container.querySelector("#mp-rules-modal");
  const dynModal = container.querySelector("#mp-dyn-modal");
  const dynBox = container.querySelector("#mp-dyn-box");

  container.querySelector("#mp-rules-close").addEventListener("click", () => rulesModal.classList.add("hidden"));
  rulesModal.addEventListener("click", (e) => { if (e.target === rulesModal) rulesModal.classList.add("hidden"); });
  dynModal.addEventListener("click", (e) => { if (e.target === dynModal) closeDynModal(); });

  function toggleFullscreen() {
    if (!document.fullscreenElement) shellEl.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function closeDynModal() {
    inspectSqIdx = null;
    manageOpen = false;
    tradeOpen = false;
    dynModal.classList.add("hidden");
  }

  // =========================================================
  // ANIMATIONS DE BILLETS VOLANTS ENTRE BANQUE / CAGNOTTE / JOUEURS
  // =========================================================
  function getAnchorRect(anchorKey) {
    let el = null;
    if (anchorKey === "bank") el = root.querySelector("#mp-bank-anchor");
    else if (anchorKey === "pot") el = root.querySelector("#mp-pot-anchor");
    else if (anchorKey) el = root.querySelector(`[data-seat-id="${anchorKey}"]`);
    if (!el) el = root.querySelector("#mp-board-wrap");
    if (!el) return null;

    const r = el.getBoundingClientRect();
    const isFs = document.fullscreenElement === shellEl;
    const base = isFs ? shellEl.getBoundingClientRect() : { left: 0, top: 0 };
    return {
      cx: r.left - base.left + r.width / 2,
      cy: r.top - base.top + r.height / 2,
      el
    };
  }

  function spawnDeltaPop(anchorKey, text, color) {
    const pt = getAnchorRect(anchorKey);
    if (!pt) return;
    const el = document.createElement("div");
    el.className = "mp-delta-pop";
    el.style.left = `${pt.cx}px`;
    el.style.top = `${pt.cy - 10}px`;
    el.style.color = color;
    el.textContent = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 1300);

    if (pt.el && pt.el.classList.contains("mp-pcard")) {
      const cls = text.startsWith("+") ? "cash-flash-gain" : "cash-flash-loss";
      pt.el.classList.remove("cash-flash-gain", "cash-flash-loss");
      void pt.el.offsetWidth;
      pt.el.classList.add(cls);
    }
  }

  function animateSingleTransfer(tr) {
    if (!tr || !tr.amount) return;
    const fromPt = getAnchorRect(tr.fromAnchor);
    const toPt = getAnchorRect(tr.toAnchor);
    if (!fromPt || !toPt) return;

    const isHeist = tr.tier === "heist";
    const isJackpot = tr.tier === "jackpot";
    const count = isHeist || isJackpot ? 11 : (tr.amount >= 300 ? 7 : 5);
    const glyph = isJackpot ? "💰" : (isHeist ? "💸" : "💵");

    // Pop immédiat sur le payeur
    if (tr.fromAnchor && tr.fromAnchor !== "bank" && tr.fromAnchor !== "pot") {
      spawnDeltaPop(tr.fromAnchor, `-${fmtEur(tr.amount)}`, "#ef4444");
    }

    // Billets qui volent en courbe vers le destinataire
    for (let i = 0; i < count; i++) {
      const delay = i * 52;
      const dur = 680 + Math.random() * 180;
      const spreadX = (Math.random() - 0.5) * 40;
      const spreadY = (Math.random() - 0.5) * 32;
      const arcLift = -55 - Math.random() * 55;

      setTimeout(() => {
        const bill = document.createElement("div");
        bill.className = "mp-fly-bill";
        bill.textContent = glyph;
        fxLayer.appendChild(bill);

        const startT = performance.now();
        const midX = (fromPt.cx + toPt.cx) / 2 + spreadX;
        const midY = Math.min(fromPt.cy, toPt.cy) + arcLift + spreadY;

        const step = (now) => {
          const u = Math.min(1, (now - startT) / dur);
          const inv = 1 - u;
          const x = inv * inv * fromPt.cx + 2 * inv * u * midX + u * u * toPt.cx;
          const y = inv * inv * fromPt.cy + 2 * inv * u * midY + u * u * toPt.cy;
          const rot = (u - 0.5) * 260 * (i % 2 === 0 ? 1 : -1);
          const alpha = u < 0.12 ? u / 0.12 : (u > 0.85 ? (1 - u) / 0.15 : 1);
          bill.style.transform = `translate(${x - 14}px, ${y - 14}px) rotate(${rot.toFixed(0)}deg) scale(${0.85 + Math.sin(u * Math.PI) * 0.35})`;
          bill.style.opacity = String(alpha);
          if (u < 1) requestAnimationFrame(step);
          else bill.remove();
        };
        requestAnimationFrame(step);
      }, delay);
    }

    // Badge du montant volant au milieu du flux
    const badge = document.createElement("div");
    badge.className = `mp-fly-amt ${isHeist ? "heist" : ""}`;
    badge.textContent = `${glyph} ${fmtEur(tr.amount)}`;
    fxLayer.appendChild(badge);
    const bStart = performance.now();
    const bDur = 920;
    const bMidX = (fromPt.cx + toPt.cx) / 2;
    const bMidY = Math.min(fromPt.cy, toPt.cy) - 52;
    const stepBadge = (now) => {
      const u = Math.min(1, (now - bStart) / bDur);
      const ease = 1 - Math.pow(1 - u, 2.2);
      const inv = 1 - ease;
      const x = inv * inv * fromPt.cx + 2 * inv * ease * bMidX + ease * ease * toPt.cx;
      const y = inv * inv * fromPt.cy + 2 * inv * ease * bMidY + ease * ease * toPt.cy;
      badge.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      badge.style.opacity = String(u > 0.8 ? (1 - u) / 0.2 : 1);
      if (u < 1) requestAnimationFrame(stepBadge);
      else badge.remove();
    };
    requestAnimationFrame(stepBadge);

    // Pop vert à l'arrivée chez le destinataire
    setTimeout(() => {
      if (tr.toAnchor && tr.toAnchor !== "bank") {
        spawnDeltaPop(tr.toAnchor, `+${fmtEur(tr.amount)}`, isJackpot ? "#facc15" : "#4ade80");
      }
    }, 640);
  }

  function playTransferBatch(batch) {
    if (!batch || !Array.isArray(batch.items) || batch.items.length === 0) return;
    transferFlashUntil = performance.now() + 3200;

    let highestTier = "normal";
    batch.items.forEach((tr, idx) => {
      if (tr.tier === "jackpot") highestTier = "jackpot";
      else if (tr.tier === "heist" && highestTier !== "jackpot") highestTier = "heist";
      setTimeout(() => animateSingleTransfer(tr), idx * 420);
    });

    if (highestTier === "jackpot") fx.jackpot();
    else if (highestTier === "heist") {
      fx.heist();
      const bw = root.querySelector("#mp-board-wrap");
      if (bw) { bw.classList.remove("shake"); void bw.offsetWidth; bw.classList.add("shake"); }
    } else if (batch.items[0]?.reason?.startsWith("Achat")) {
      fx.buy();
    } else {
      fx.cash();
    }
  }

  // =========================================================
  // ANIMATION SAUTILLEMENT DU PION CASE PAR CASE
  // =========================================================
  function stopHopAnimation() {
    clearTimeout(hopTimer);
    hopTimer = null;
    hopAnimRunning = false;
    visualPosOverrides = {};
  }

  function runPawnHopSequence(moveInfo, onDone) {
    stopHopAnimation();
    if (!moveInfo || !moveInfo.playerId || !Array.isArray(moveInfo.path) || moveInfo.path.length === 0) {
      if (onDone) onDone();
      return;
    }

    const pid = moveInfo.playerId;
    const path = moveInfo.path;
    const startSq = typeof moveInfo.fromPos === "number" ? moveInfo.fromPos : path[0];
    const stepMs = Math.max(85, Math.min(195, Math.round(1350 / Math.max(1, path.length))));

    hopAnimRunning = true;
    visualPosOverrides[pid] = startSq;
    let stepIdx = 0;

    function placeTokenAt(sqIdx, doHopAnim) {
      visualPosOverrides[pid] = sqIdx;
      const tokEl = root.querySelector(`[data-token-pid="${pid}"]`);
      const destContainer = root.querySelector(`[data-sq-tokens="${sqIdx}"]`);
      if (tokEl && destContainer) {
        destContainer.appendChild(tokEl);
        if (doHopAnim) {
          tokEl.classList.remove("hopping");
          void tokEl.offsetWidth;
          tokEl.classList.add("hopping");
        }
      }
      root.querySelectorAll(".mp-sq.active-pos").forEach((s) => s.classList.remove("active-pos"));
      root.querySelector(`[data-inspect="${sqIdx}"]`)?.classList.add("active-pos");
    }

    placeTokenAt(startSq, false);

    function nextStep() {
      if (stepIdx >= path.length) {
        hopAnimRunning = false;
        delete visualPosOverrides[pid];
        if (moveInfo.toJail) fx.jail();
        if (onDone) onDone();
        return;
      }
      const nextSq = path[stepIdx];
      placeTokenAt(nextSq, true);
      fx.hop(stepIdx);
      stepIdx++;
      hopTimer = setTimeout(nextStep, stepMs);
    }

    hopTimer = setTimeout(nextStep, 120);
  }

  // --- HELPERS MÉTIER MONOPOLY ---
  function cloneState(st) {
    return JSON.parse(JSON.stringify(st));
  }

  function hasMonopoly(st, pid, group) {
    const members = GROUP_MEMBERS[group];
    if (!members || !pid) return false;
    return members.every((idx) => {
      const pr = st.properties?.[String(idx)];
      return pr && pr.owner === pid && !pr.mortgaged;
    });
  }

  function countOwnedInGroup(st, pid, group) {
    return (GROUP_MEMBERS[group] || []).filter((idx) => {
      const pr = st.properties?.[String(idx)];
      return pr && pr.owner === pid && !pr.mortgaged;
    }).length;
  }

  function getOwnedPropsOf(st, pid) {
    const list = [];
    Object.entries(st.properties || {}).forEach(([k, pr]) => {
      if (pr && pr.owner === pid) list.push({ idx: Number(k), sq: BOARD[Number(k)], ...pr });
    });
    return list.sort((a, b) => a.idx - b.idx);
  }

  function computeRent(st, sqIdx, diceSum = 7) {
    const sq = BOARD[sqIdx];
    const pr = st.properties?.[String(sqIdx)];
    if (!sq || !pr || !pr.owner || pr.mortgaged) return 0;

    if (sq.type === "prop") {
      const lvl = pr.level || 0;
      if (lvl === 0) return sq.rents[0] * (hasMonopoly(st, pr.owner, sq.group) ? 2 : 1);
      return sq.rents[Math.min(7, lvl)] || sq.rents[0];
    }
    if (sq.type === "rail") return [0, 25, 50, 100, 200][countOwnedInGroup(st, pr.owner, "rail")] || 25;
    if (sq.type === "util") return (diceSum || 7) * (countOwnedInGroup(st, pr.owner, "util") >= 2 ? 10 : 4);
    return 0;
  }

  function canBuildOn(st, pid, sqIdx) {
    const sq = BOARD[sqIdx];
    const pr = st.properties?.[String(sqIdx)];
    if (!sq || sq.type !== "prop" || !pr || pr.owner !== pid || pr.mortgaged) return { ok: false, why: "Non constructible" };
    if (!hasMonopoly(st, pid, sq.group)) return { ok: false, why: "Il faut toute la couleur (non hypothéquée)" };
    const lvl = pr.level || 0;
    if (lvl >= 7) return { ok: false, why: "Maximum atteint (3 Hôtels 🏨🏨🏨)" };
    const minLvl = Math.min(...GROUP_MEMBERS[sq.group].map((i) => st.properties?.[String(i)]?.level || 0));
    if (lvl > minLvl) return { ok: false, why: "Construis uniformément sur la couleur" };
    const cost = nextBuildCost(sq, lvl);
    if ((st.players?.[pid]?.cash || 0) < cost) return { ok: false, why: `Coût ${fmtEur(cost)} (cash insuffisant)` };
    return { ok: true, cost };
  }

  function canSellBuildOn(st, pid, sqIdx) {
    const sq = BOARD[sqIdx];
    const pr = st.properties?.[String(sqIdx)];
    if (!sq || sq.type !== "prop" || !pr || pr.owner !== pid || (pr.level || 0) <= 0) return { ok: false };
    const maxLvl = Math.max(...GROUP_MEMBERS[sq.group].map((i) => st.properties?.[String(i)]?.level || 0));
    if ((pr.level || 0) < maxLvl) return { ok: false, why: "Vends d'abord sur la case la plus construite" };
    const prevCost = nextBuildCost(sq, (pr.level || 1) - 1);
    return { ok: true, refund: Math.round(prevCost / 2) };
  }

  function computeNetWorth(st, pid) {
    const p = st.players?.[pid];
    if (!p || p.bankrupt) return 0;
    let total = p.cash || 0;
    getOwnedPropsOf(st, pid).forEach((item) => {
      total += item.mortgaged ? Math.round(item.sq.price / 2) : item.sq.price;
      const lvl = item.level || 0;
      for (let l = 0; l < lvl; l++) total += nextBuildCost(item.sq, l);
    });
    return total;
  }

  function pushLog(st, msg) {
    const arr = Array.isArray(st.logs) ? [...st.logs] : [];
    arr.unshift({ id: `lg_${serverNow()}_${Math.random().toString(36).slice(2, 5)}`, text: msg });
    st.logs = arr.slice(0, 14);
  }

  function beginTransferBatch(st) {
    st._pendingTransfers = [];
  }

  function pushTransfer(st, { fromId = null, toId = null, fromAnchor = "bank", toAnchor = "bank", fromLabel = "🏦 Banque", toLabel = "💰 Cagnotte", amount, reason, forceTier = null }) {
    if (!amount || amount <= 0) return;
    const fP = fromId ? st.players?.[fromId] : null;
    const tP = toId ? st.players?.[toId] : null;
    const tier = forceTier || (amount >= 800 ? "heist" : (amount >= 300 ? "heavy" : "normal"));
    const item = {
      fromAnchor: fromId || fromAnchor,
      toAnchor: toId || toAnchor,
      fromName: fP ? `${TOKEN_BY_ID[fP.token]?.icon || ""} ${fP.name}` : fromLabel,
      fromColor: fP?.color || "#94a3b8",
      toName: tP ? `${TOKEN_BY_ID[tP.token]?.icon || ""} ${tP.name}` : toLabel,
      toColor: tP?.color || "#facc15",
      amount: Math.round(amount),
      reason: reason || "",
      tier
    };
    if (!st._pendingTransfers) st._pendingTransfers = [];
    st._pendingTransfers.push(item);
    st.lastTransfer = { ...item, id: `tr_${serverNow()}_${Math.random().toString(36).slice(2, 6)}`, ts: serverNow() };
  }

  function commitTransferBatch(st) {
    if (st._pendingTransfers && st._pendingTransfers.length > 0) {
      st.transferBatch = {
        id: `tb_${serverNow()}_${Math.random().toString(36).slice(2, 6)}`,
        items: st._pendingTransfers,
        ts: serverNow()
      };
    }
    delete st._pendingTransfers;
  }

  function aliveOrder(st) {
    return (st.order || []).filter((pid) => st.players?.[pid] && !st.players[pid].bankrupt);
  }

  function checkWinnerInState(st) {
    const alive = aliveOrder(st);
    if (alive.length <= 1) {
      st.phase = "ended";
      st.winnerId = alive[0] || null;
      const wp = st.winnerId ? st.players[st.winnerId] : null;
      pushLog(st, `🏆 ${wp ? wp.name : "Vainqueur"} remporte le Monopoly D+ !`);
      return true;
    }
    return false;
  }

  function chargePlayer(st, pid, amount, creditorId, reason) {
    const p = st.players[pid];
    if (!p || amount <= 0) return true;
    if (p.cash >= amount) {
      p.cash -= amount;
      if (creditorId === "pot") {
        st.pot = (st.pot || 0) + amount;
        pushTransfer(st, { fromId: pid, toAnchor: "pot", toLabel: "💰 Cagnotte", amount, reason });
      } else if (creditorId && st.players?.[creditorId]) {
        st.players[creditorId].cash += amount;
        pushTransfer(st, { fromId: pid, toId: creditorId, amount, reason });
      } else {
        pushTransfer(st, { fromId: pid, toAnchor: "bank", toLabel: "🏦 Banque", amount, reason });
      }
      return true;
    }
    st.pendingDebt = { debtorId: pid, creditorId: creditorId || "pot", amount, reason };
    st.turnStep = "debt";
    pushLog(st, `🚨 ${p.name} doit ${fmtEur(amount)} (${reason}) mais n'a que ${fmtEur(p.cash)} !`);
    return false;
  }

  function buildForwardPath(fromPos, steps) {
    const path = [];
    for (let k = 1; k <= steps; k++) path.push((fromPos + k) % 40);
    return path;
  }

  function resolveLanding(st, pid, newPos, diceSum, passedGo, hopPath) {
    const p = st.players[pid];
    p.pos = newPos;
    const sq = BOARD[newPos];

    if (passedGo && newPos !== 0) {
      p.cash += 200;
      pushTransfer(st, { fromAnchor: "bank", fromLabel: "🏦 Banque", toId: pid, amount: 200, reason: "Passage Départ !" });
      pushLog(st, `🏁 ${p.name} passe par Départ (+200 €) !`);
    }

    if (sq.type === "go") {
      p.cash += 300;
      pushTransfer(st, { fromAnchor: "bank", fromLabel: "🏦 Départ", toId: pid, amount: 300, reason: "Pile sur Départ !" });
      pushLog(st, `🏁 ${p.name} tombe pile sur DÉPART (+300 €) !`);
      st.turnStep = "end";
      return;
    }

    if (sq.type === "gojail") {
      p.pos = 10;
      p.inJail = true;
      p.jailTurns = 0;
      st.doublesCount = 0;
      st.canRollAgain = false;
      st.turnStep = "end";
      if (hopPath) hopPath.push(10);
      st._movedToJail = true;
      st.lastCard = { type: "jail", text: `🚔 ${p.name} file direct en PRISON !` };
      pushLog(st, `🚔 ${p.name} va en Prison sans passer par Départ !`);
      return;
    }

    if (sq.type === "jail") {
      pushLog(st, `⛓️ ${p.name} rend une simple visite à la Prison.`);
      st.turnStep = "end";
      return;
    }

    if (sq.type === "park") {
      const pot = st.pot || 0;
      if (pot > 0) {
        p.cash += pot;
        st.pot = 0;
        pushTransfer(st, { fromAnchor: "pot", fromLabel: "💰 CAGNOTTE", toId: pid, amount: pot, reason: "JACKPOT PARC GRATUIT !", forceTier: "jackpot" });
        pushLog(st, `🎰 JACKPOT ! ${p.name} rafle ${fmtEur(pot)} de la Cagnotte !`);
      } else {
        pushLog(st, `🅿️ ${p.name} se repose au Parc Gratuit (cagnotte vide).`);
      }
      st.turnStep = "end";
      return;
    }

    if (sq.type === "tax") {
      pushLog(st, `💸 ${p.name} tombe sur ${sq.name} (${fmtEur(sq.amount)} → Cagnotte).`);
      if (chargePlayer(st, pid, sq.amount, "pot", sq.name)) st.turnStep = "end";
      return;
    }

    if (sq.type === "chance" || sq.type === "comm") {
      const deck = sq.type === "chance" ? CHANCE_CARDS : COMM_CARDS;
      const card = deck[Math.floor(Math.random() * deck.length)];
      const tag = sq.type === "chance" ? "❓ CHANCE" : "📦 CAISSE";
      st.lastCard = { type: sq.type, text: `${tag} : ${card.text}` };
      pushLog(st, `${tag} (${p.name}) : ${card.text}`);

      if (card.kind === "gain") {
        p.cash += card.amount;
        pushTransfer(st, { fromAnchor: "bank", fromLabel: tag, toId: pid, amount: card.amount, reason: "Carte bonus" });
        st.turnStep = "end";
      } else if (card.kind === "pay_pot") {
        if (chargePlayer(st, pid, card.amount, "pot", tag)) st.turnStep = "end";
      } else if (card.kind === "jail_card") {
        p.jailCards = (p.jailCards || 0) + 1;
        st.turnStep = "end";
      } else if (card.kind === "jail") {
        p.pos = 10;
        p.inJail = true;
        p.jailTurns = 0;
        st.doublesCount = 0;
        st.canRollAgain = false;
        st.turnStep = "end";
        if (hopPath) hopPath.push(10);
        st._movedToJail = true;
      } else if (card.kind === "move_to") {
        const dist = (card.pos - p.pos + 40) % 40;
        if (hopPath) hopPath.push(...buildForwardPath(p.pos, dist));
        const pass = card.pos < p.pos || card.pos === 0;
        resolveLanding(st, pid, card.pos, diceSum, pass, hopPath);
      } else if (card.kind === "move_rel") {
        const steps = Math.abs(card.delta);
        const sign = card.delta >= 0 ? 1 : -1;
        for (let k = 1; k <= steps; k++) {
          if (hopPath) hopPath.push((p.pos + sign * k + 40) % 40);
        }
        const target = (p.pos + card.delta + 40) % 40;
        resolveLanding(st, pid, target, diceSum, false, hopPath);
      } else if (card.kind === "nearest_rail") {
        const rails = [5, 15, 25, 35];
        const nextR = rails.find((r) => r > p.pos) ?? 5;
        const dist = (nextR - p.pos + 40) % 40;
        if (hopPath) hopPath.push(...buildForwardPath(p.pos, dist));
        resolveLanding(st, pid, nextR, diceSum, nextR < p.pos, hopPath);
      } else if (card.kind === "collect_all") {
        aliveOrder(st).forEach((oid) => {
          if (oid === pid) return;
          const op = st.players[oid];
          const take = Math.min(op.cash, card.amount);
          if (take > 0) {
            op.cash -= take;
            p.cash += take;
            pushTransfer(st, { fromId: oid, toId: pid, amount: take, reason: "Tournée au sommet" });
          }
        });
        st.turnStep = "end";
      } else if (card.kind === "pay_all") {
        const others = aliveOrder(st).filter((oid) => oid !== pid);
        const total = others.length * card.amount;
        if (p.cash >= total) {
          others.forEach((oid) => {
            p.cash -= card.amount;
            st.players[oid].cash += card.amount;
            pushTransfer(st, { fromId: pid, toId: oid, amount: card.amount, reason: "Tournée Biscotte" });
          });
          st.turnStep = "end";
        } else {
          if (chargePlayer(st, pid, total, "pot", "Tournée générale")) st.turnStep = "end";
        }
      } else if (card.kind === "repairs") {
        let houses = 0, hotels = 0;
        getOwnedPropsOf(st, pid).forEach((pr) => {
          const l = pr.level || 0;
          if (l >= 1 && l <= 4) houses += l;
          else if (l >= 5) hotels += (l - 4);
        });
        const due = houses * card.house + hotels * card.hotel;
        if (due > 0) {
          if (chargePlayer(st, pid, due, "pot", `Travaux (${houses}🏠 ${hotels}🏨)`)) st.turnStep = "end";
        } else {
          st.turnStep = "end";
        }
      }
      return;
    }

    // Propriété achetable
    const pr = st.properties?.[String(newPos)];
    if (!pr || !pr.owner) {
      if (p.cash >= sq.price) {
        st.turnStep = "buy";
        pushLog(st, `🏷️ ${p.name} arrive sur ${sq.name} (${fmtEur(sq.price)} libre).`);
      } else {
        st.turnStep = "end";
        pushLog(st, `🏷️ ${p.name} arrive sur ${sq.name} (${fmtEur(sq.price)}) — pas assez de cash.`);
      }
      return;
    }

    if (pr.owner === pid) {
      pushLog(st, `🏡 ${p.name} est chez lui sur ${sq.name}.`);
      st.turnStep = "end";
      return;
    }

    if (pr.mortgaged) {
      pushLog(st, `🔒 ${sq.name} est hypothéqué — loyer gratuit pour ${p.name} !`);
      st.turnStep = "end";
      return;
    }

    const rent = computeRent(st, newPos, diceSum);
    const ownerP = st.players[pr.owner];
    const bTag = pr.level ? ` ${levelBadge(pr.level)}` : "";
    const reason = `Loyer ${sq.short}${bTag}`;
    pushLog(st, `💸 ${p.name} paie ${fmtEur(rent)} à ${ownerP?.name || "?"} (${sq.name}${bTag}) !`);
    if (chargePlayer(st, pid, rent, pr.owner, reason)) {
      st.turnStep = "end";
    }
  }

  // --- APPLIQUE LE RÉSULTAT UNE FOIS QUE LES DÉS 3D SONT RETOMBÉS ---
  async function applyRollOutcome(throwPayload, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || st0.turnStep !== "roll") return;
    if (!byBot && !myTurnAllowed(st0)) return;

    const st = cloneState(st0);
    const pid = st.turnPlayerId;
    const p = st.players[pid];
    if (!p || p.bankrupt) return;

    const d1 = throwPayload?.values?.[0] || (1 + Math.floor(Math.random() * 6));
    const d2 = throwPayload?.values?.[1] || (1 + Math.floor(Math.random() * 6));
    const sum = d1 + d2;
    const isDouble = d1 === d2;
    const now = serverNow();

    beginTransferBatch(st);
    st.activeThrow = null;
    st.lastCard = null;
    st._movedToJail = false;
    st.lastRoll = { id: throwPayload?.id || `rl_${now}`, d1, d2, sum, isDouble, rollerId: pid, rollerName: p.name, ts: now };

    const fromPos = p.pos;
    const hopPath = [];

    if (p.inJail) {
      if (isDouble) {
        p.inJail = false;
        p.jailTurns = 0;
        st.canRollAgain = false;
        pushLog(st, `🔓 DOUBLE (${d1}+${d2}) ! ${p.name} s'évade de Prison !`);
        hopPath.push(...buildForwardPath(fromPos, sum));
        resolveLanding(st, pid, (fromPos + sum) % 40, sum, false, hopPath);
      } else {
        p.jailTurns = (p.jailTurns || 0) + 1;
        if (p.jailTurns >= 3) {
          p.inJail = false;
          p.jailTurns = 0;
          pushLog(st, `⛓️ 3ᵉ essai raté (${d1}+${d2}) : ${p.name} paie 50 € et sort !`);
          if (chargePlayer(st, pid, 50, "pot", "Caution obligatoire")) {
            hopPath.push(...buildForwardPath(fromPos, sum));
            resolveLanding(st, pid, (fromPos + sum) % 40, sum, false, hopPath);
          }
        } else {
          pushLog(st, `⛓️ ${p.name} fait ${d1}+${d2} — reste en Prison (essai ${p.jailTurns}/3).`);
          st.turnStep = "end";
        }
      }
    } else if (isDouble && (st.doublesCount || 0) >= 2) {
      p.pos = 10;
      p.inJail = true;
      p.jailTurns = 0;
      st.doublesCount = 0;
      st.canRollAgain = false;
      st.turnStep = "end";
      hopPath.push(10);
      st._movedToJail = true;
      st.lastCard = { type: "jail", text: `🚔 3 DOUBLES D'AFFILÉE ! ${p.name} part direct en Prison !` };
      pushLog(st, `🚔 3 doubles d'affilée pour ${p.name} → Prison !`);
    } else {
      if (isDouble) {
        st.doublesCount = (st.doublesCount || 0) + 1;
        st.canRollAgain = true;
      } else {
        st.doublesCount = 0;
        st.canRollAgain = false;
      }
      hopPath.push(...buildForwardPath(fromPos, sum));
      const newPos = (fromPos + sum) % 40;
      const passedGo = fromPos + sum >= 40;
      pushLog(st, `🎲 ${p.name} lance ${d1} + ${d2} = ${sum}${isDouble ? " (DOUBLE !)" : ""}.`);
      resolveLanding(st, pid, newPos, sum, passedGo, hopPath);
    }

    if (hopPath.length > 0) {
      st.lastMove = {
        id: `mv_${now}_${Math.random().toString(36).slice(2, 5)}`,
        playerId: pid,
        fromPos,
        path: hopPath,
        toJail: Boolean(st._movedToJail),
        ts: now
      };
    }
    delete st._movedToJail;
    commitTransferBatch(st);
    await ctx.setData("", st);
  }

  function myTurnAllowed(st) {
    if (!st || st.phase !== "playing") return false;
    const curId = st.turnPlayerId;
    if (curId === ctx.myId) return true;
    const curP = st.players?.[curId];
    if (curP && !curP.isBot && !ctx.getPlayers()[curId] && ctx.isHost()) return true;
    return false;
  }

  // Ouvre le lancer Pokéball 3D directement sur le plateau !
  function openInteractive3DRoll() {
    const st = latestState;
    if (!st || st.phase !== "playing" || st.turnStep !== "roll" || st.activeThrow || hopAnimRunning) return;
    if (!myTurnAllowed(st)) return;
    const curP = st.players?.[st.turnPlayerId];
    if (!curP) return;

    const boardEl = root.querySelector("#mp-board-wrap");
    if (boardEl) dice3d.attach(boardEl);

    dice3d.promptThrow({
      count: 2,
      title: `👆 ${curP.name} : attrape les 2 dés et lance sur le plateau !`,
      accentColor: curP.color || "#facc15",
      rollerName: curP.name,
      rollerColor: curP.color || "#facc15",
      onRelease: (throwPayload) => {
        ctx.updateData("", {
          activeThrow: { ...throwPayload, playerId: curP.id, ts: serverNow() }
        });
      },
      onComplete: (throwPayload) => {
        applyRollOutcome(throwPayload, false);
      }
    });
  }

  async function actionPayJail(useCard = false, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || st0.turnStep !== "roll") return;
    if (!byBot && !myTurnAllowed(st0)) return;
    const st = cloneState(st0);
    const pid = st.turnPlayerId;
    const p = st.players[pid];
    if (!p || !p.inJail) return;

    beginTransferBatch(st);
    if (useCard) {
      if ((p.jailCards || 0) <= 0) return;
      p.jailCards -= 1;
      p.inJail = false;
      p.jailTurns = 0;
      pushLog(st, `🔑 ${p.name} utilise sa Carte Sortie de Prison !`);
    } else {
      if (p.cash < 50) return;
      p.cash -= 50;
      st.pot = (st.pot || 0) + 50;
      p.inJail = false;
      p.jailTurns = 0;
      pushTransfer(st, { fromId: pid, toAnchor: "pot", toLabel: "💰 Cagnotte", amount: 50, reason: "Caution de Prison" });
      pushLog(st, `🔓 ${p.name} paie 50 € de caution et sort de Prison !`);
    }
    commitTransferBatch(st);
    await ctx.setData("", st);
  }

  async function actionBuyCurrent(buy = true, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || st0.turnStep !== "buy") return;
    if (!byBot && !myTurnAllowed(st0)) return;

    const st = cloneState(st0);
    const pid = st.turnPlayerId;
    const p = st.players[pid];
    const sq = BOARD[p.pos];
    beginTransferBatch(st);

    if (buy && p.cash >= sq.price) {
      p.cash -= sq.price;
      if (!st.properties) st.properties = {};
      st.properties[String(sq.i)] = { owner: pid, level: 0, mortgaged: false };
      pushTransfer(st, { fromId: pid, toAnchor: "bank", toLabel: "🏦 Banque", amount: sq.price, reason: `Achat ${sq.short}` });
      pushLog(st, `🏠 ${p.name} achète ${sq.name} pour ${fmtEur(sq.price)} !`);
    } else {
      pushLog(st, `⏭️ ${p.name} n'achète pas ${sq.name}.`);
    }
    st.turnStep = "end";
    commitTransferBatch(st);
    await ctx.setData("", st);
  }

  async function actionBuild(sqIdx, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing") return;
    const pid = byBot ? st0.turnPlayerId : ctx.myId;
    if (!byBot && st0.turnPlayerId !== ctx.myId) return;

    const st = cloneState(st0);
    const chk = canBuildOn(st, pid, sqIdx);
    if (!chk.ok) return;
    const p = st.players[pid];
    const sq = BOARD[sqIdx];
    const pr = st.properties[String(sqIdx)];

    beginTransferBatch(st);
    p.cash -= chk.cost;
    pr.level = (pr.level || 0) + 1;
    pushTransfer(st, { fromId: pid, toAnchor: "bank", toLabel: "🏦 Travaux", amount: chk.cost, reason: `${levelLabel(pr.level)} sur ${sq.short}` });
    pushLog(st, `🏗️ ${p.name} construit ${levelLabel(pr.level)} ${levelBadge(pr.level)} sur ${sq.name} (${fmtEur(chk.cost)}) !`);
    commitTransferBatch(st);
    fx.build();
    await ctx.setData("", st);
  }

  async function actionSellBuild(sqIdx, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing") return;
    const pid = byBot ? st0.turnPlayerId : ctx.myId;
    if (!byBot && st0.turnPlayerId !== ctx.myId) return;

    const st = cloneState(st0);
    const chk = canSellBuildOn(st, pid, sqIdx);
    if (!chk.ok) return;
    const p = st.players[pid];
    const sq = BOARD[sqIdx];
    const pr = st.properties[String(sqIdx)];

    beginTransferBatch(st);
    pr.level -= 1;
    p.cash += chk.refund;
    pushTransfer(st, { fromAnchor: "bank", fromLabel: "🏦 Banque", toId: pid, amount: chk.refund, reason: `Revente sur ${sq.short}` });
    pushLog(st, `🔨 ${p.name} revend un bâtiment sur ${sq.name} (+${fmtEur(chk.refund)}).`);
    commitTransferBatch(st);
    await ctx.setData("", st);
  }

  async function actionToggleMortgage(sqIdx, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing") return;
    const pid = byBot ? st0.turnPlayerId : ctx.myId;
    if (!byBot && st0.turnPlayerId !== ctx.myId) return;

    const st = cloneState(st0);
    const sq = BOARD[sqIdx];
    const pr = st.properties?.[String(sqIdx)];
    const p = st.players[pid];
    if (!sq || !pr || pr.owner !== pid) return;

    beginTransferBatch(st);
    if (!pr.mortgaged) {
      if (sq.group && (GROUP_MEMBERS[sq.group] || []).some((i) => (st.properties?.[String(i)]?.level || 0) > 0)) return;
      const gain = Math.round(sq.price / 2);
      pr.mortgaged = true;
      p.cash += gain;
      pushTransfer(st, { fromAnchor: "bank", fromLabel: "🏦 Banque", toId: pid, amount: gain, reason: `Hypothèque ${sq.short}` });
      pushLog(st, `🏦 ${p.name} hypothèque ${sq.name} (+${fmtEur(gain)}).`);
    } else {
      const cost = Math.round(sq.price * 0.55);
      if (p.cash < cost) return;
      pr.mortgaged = false;
      p.cash -= cost;
      pushTransfer(st, { fromId: pid, toAnchor: "bank", toLabel: "🏦 Banque", amount: cost, reason: `Levée hypothèque ${sq.short}` });
      pushLog(st, `🔓 ${p.name} lève l'hypothèque de ${sq.name} (-${fmtEur(cost)}).`);
    }
    commitTransferBatch(st);
    await ctx.setData("", st);
  }

  async function actionPayDebt(byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || st0.turnStep !== "debt" || !st0.pendingDebt) return;
    if (!byBot && !myTurnAllowed(st0)) return;

    const st = cloneState(st0);
    const d = st.pendingDebt;
    const p = st.players[d.debtorId];
    if (!p || p.cash < d.amount) return;

    beginTransferBatch(st);
    p.cash -= d.amount;
    if (d.creditorId === "pot") {
      st.pot = (st.pot || 0) + d.amount;
      pushTransfer(st, { fromId: d.debtorId, toAnchor: "pot", toLabel: "💰 Cagnotte", amount: d.amount, reason: d.reason });
    } else if (d.creditorId && st.players?.[d.creditorId]) {
      st.players[d.creditorId].cash += d.amount;
      pushTransfer(st, { fromId: d.debtorId, toId: d.creditorId, amount: d.amount, reason: d.reason });
    }
    st.pendingDebt = null;
    st.turnStep = "end";
    commitTransferBatch(st);
    pushLog(st, `✅ ${p.name} a réuni les fonds et payé ${fmtEur(d.amount)} !`);
    await ctx.setData("", st);
  }

  async function actionBankrupt(byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing") return;
    if (!byBot && !myTurnAllowed(st0)) return;

    const st = cloneState(st0);
    const pid = st.pendingDebt?.debtorId || st.turnPlayerId;
    const creditorId = st.pendingDebt?.creditorId || null;
    const p = st.players[pid];
    if (!p || p.bankrupt) return;

    const remCash = Math.max(0, p.cash || 0);
    p.cash = 0;
    p.bankrupt = true;
    p.inJail = false;

    if (creditorId && creditorId !== "pot" && st.players?.[creditorId] && !st.players[creditorId].bankrupt) {
      st.players[creditorId].cash += remCash;
      Object.values(st.properties || {}).forEach((pr) => {
        if (pr && pr.owner === pid) { pr.owner = creditorId; pr.level = 0; }
      });
      st.players[creditorId].jailCards = (st.players[creditorId].jailCards || 0) + (p.jailCards || 0);
      pushLog(st, `💀 FAILLITE ! ${p.name} est ruiné — ${st.players[creditorId].name} récupère tous ses biens !`);
    } else {
      st.pot = (st.pot || 0) + remCash;
      Object.keys(st.properties || {}).forEach((k) => {
        if (st.properties[k]?.owner === pid) delete st.properties[k];
      });
      pushLog(st, `💀 FAILLITE ! ${p.name} est éliminé, ses biens retournent à la banque !`);
    }

    p.jailCards = 0;
    st.pendingDebt = null;
    st.canRollAgain = false;
    st.doublesCount = 0;
    fx.bankrupt();

    if (!checkWinnerInState(st)) {
      const alive = aliveOrder(st);
      const curIdx = (st.order || []).indexOf(pid);
      let nxt = alive[0];
      for (let step = 1; step <= (st.order || []).length; step++) {
        const cand = st.order[(curIdx + step) % st.order.length];
        if (alive.includes(cand)) { nxt = cand; break; }
      }
      st.turnPlayerId = nxt;
      st.turnStep = "roll";
    }
    await ctx.setData("", st);
  }

  async function actionEndTurn(byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || st0.turnStep !== "end") return;
    if (!byBot && !myTurnAllowed(st0)) return;

    const st = cloneState(st0);
    const pid = st.turnPlayerId;
    const p = st.players[pid];

    if (st.canRollAgain && p && !p.inJail && !p.bankrupt) {
      st.canRollAgain = false;
      st.turnStep = "roll";
      pushLog(st, `⚡ Double ! ${p.name} relance les dés !`);
    } else {
      const alive = aliveOrder(st);
      const curIdx = (st.order || []).indexOf(pid);
      let nxt = alive[0];
      for (let step = 1; step <= (st.order || []).length; step++) {
        const cand = st.order[(curIdx + step) % st.order.length];
        if (alive.includes(cand)) { nxt = cand; break; }
      }
      st.turnPlayerId = nxt;
      st.turnStep = "roll";
      st.doublesCount = 0;
      st.canRollAgain = false;
      st.pendingTrade = null;
    }
    await ctx.setData("", st);
  }

  // --- ÉCHANGES ---
  async function sendTradeOffer() {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || st0.turnPlayerId !== ctx.myId) return;
    if (!tradeDraft.toId || !st0.players?.[tradeDraft.toId]) return;
    const giveCash = Math.max(0, Math.min(st0.players[ctx.myId].cash, Math.round(Number(tradeDraft.giveCash) || 0)));
    const askCash = Math.max(0, Math.min(st0.players[tradeDraft.toId].cash, Math.round(Number(tradeDraft.askCash) || 0)));
    if (tradeDraft.giveProps.length === 0 && tradeDraft.askProps.length === 0 && giveCash === 0 && askCash === 0) return;

    const offer = {
      id: `trd_${serverNow()}`,
      fromId: ctx.myId,
      toId: tradeDraft.toId,
      giveProps: [...tradeDraft.giveProps],
      askProps: [...tradeDraft.askProps],
      giveCash,
      askCash
    };
    closeDynModal();
    await ctx.updateData("", { pendingTrade: offer });
  }

  async function respondTrade(accept, byBot = false) {
    const st0 = latestState;
    if (!st0 || !st0.pendingTrade) return;
    const tr = st0.pendingTrade;
    if (!byBot && tr.toId !== ctx.myId && tr.fromId !== ctx.myId) return;

    const st = cloneState(st0);
    const pFrom = st.players[tr.fromId];
    const pTo = st.players[tr.toId];
    beginTransferBatch(st);

    if (accept && pFrom && pTo && pFrom.cash >= tr.giveCash && pTo.cash >= tr.askCash) {
      pFrom.cash = pFrom.cash - tr.giveCash + tr.askCash;
      pTo.cash = pTo.cash - tr.askCash + tr.giveCash;
      (tr.giveProps || []).forEach((idx) => {
        if (st.properties?.[String(idx)]?.owner === tr.fromId) {
          st.properties[String(idx)].owner = tr.toId;
          st.properties[String(idx)].level = 0;
        }
      });
      (tr.askProps || []).forEach((idx) => {
        if (st.properties?.[String(idx)]?.owner === tr.toId) {
          st.properties[String(idx)].owner = tr.fromId;
          st.properties[String(idx)].level = 0;
        }
      });
      if (tr.giveCash > tr.askCash) {
        pushTransfer(st, { fromId: tr.fromId, toId: tr.toId, amount: tr.giveCash - tr.askCash, reason: "Échange conclu 🤝" });
      } else if (tr.askCash > tr.giveCash) {
        pushTransfer(st, { fromId: tr.toId, toId: tr.fromId, amount: tr.askCash - tr.giveCash, reason: "Échange conclu 🤝" });
      }
      pushLog(st, `🤝 Échange conclu entre ${pFrom.name} et ${pTo.name} !`);
    } else {
      pushLog(st, `❌ Échange annulé / refusé.`);
    }
    st.pendingTrade = null;
    commitTransferBatch(st);
    await ctx.setData("", st);
  }

  // --- DÉMARRAGE ---
  async function startGame() {
    if (!ctx.isHost()) return;
    const humans = Object.values(ctx.getPlayers());
    const picks = latestState?.picks || {};
    const usedTokens = new Set();

    const playersObj = {};
    const order = [];

    const pickFreeToken = (pref) => {
      if (pref && TOKEN_BY_ID[pref] && !usedTokens.has(pref)) {
        usedTokens.add(pref);
        return pref;
      }
      const free = TOKENS.find((t) => !usedTokens.has(t.id)) || TOKENS[0];
      usedTokens.add(free.id);
      return free.id;
    };

    humans.forEach((p) => {
      const tok = pickFreeToken(picks[p.id]);
      playersObj[p.id] = {
        id: p.id, name: p.name, color: p.color, avatar: p.avatar || "",
        token: tok, isBot: false,
        cash: cfgStartCash, pos: 0, inJail: false, jailTurns: 0, jailCards: 0, bankrupt: false
      };
      order.push(p.id);
    });

    const nbBots = Math.min(3, cfgBots > 0 ? cfgBots : (humans.length < 2 ? 2 : 0));
    for (let i = 0; i < nbBots; i++) {
      const bp = BOT_PROFILES[i % BOT_PROFILES.length];
      const bid = `mbot_${i + 1}`;
      const tok = pickFreeToken(bp.token);
      playersObj[bid] = {
        id: bid, name: bp.name, color: bp.color, avatar: "",
        token: tok, isBot: true,
        cash: cfgStartCash, pos: 0, inJail: false, jailTurns: 0, jailCards: 0, bankrupt: false
      };
      order.push(bid);
    }

    if (order.length < 2) {
      alert("Il faut au moins 2 joueurs (ou ajoute un Bot IA pour tester en solo) !");
      return;
    }

    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    const now = serverNow();
    publishedMatchId = null;
    lastMoveAnimId = null;
    lastTransferBatchId = null;
    stopHopAnimation();
    dice3d.hide();

    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      order,
      players: playersObj,
      properties: {},
      pot: cfgStartPot,
      turnPlayerId: order[0],
      turnStep: "roll",
      doublesCount: 0,
      canRollAgain: false,
      activeThrow: null,
      lastRoll: { id: `init_${now}`, d1: 6, d2: 6, sum: 12, isDouble: false, rollerName: "", ts: now },
      lastMove: null,
      lastTransfer: null,
      transferBatch: null,
      lastCard: null,
      pendingDebt: null,
      pendingTrade: null,
      winnerId: null,
      logs: [{ id: `lg_${now}`, text: `🎩 Bienvenue au Monopoly D+ ! ${playersObj[order[0]].name} commence avec ${fmtEur(cfgStartCash)} !` }]
    });
  }

  function publishWinScore(st) {
    if (!ctx.isHost() || !st?.matchId || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const ranked = (st.order || []).map((pid) => ({
      ...st.players[pid],
      worth: computeNetWorth(st, pid)
    })).sort((a, b) => (a.bankrupt ? 1 : 0) - (b.bankrupt ? 1 : 0) || b.worth - a.worth);

    const humans = ranked.filter((p) => !p.isBot);
    if (humans.length === 0) return;
    const winId = st.winnerId || ranked[0]?.id;
    const winP = st.players?.[winId] || ranked[0];

    ctx.publishScore?.(st.matchId, humans.map((h) => ({
      name: h.name,
      color: h.color,
      pts: h.id === winId ? 1 : 0,
      wins: h.id === winId ? 1 : 0,
      games: 1
    })), {
      title: `🎩 ${winP?.name || "?"} (${TOKEN_BY_ID[winP?.token]?.icon || "🎩"})`,
      scoreLabel: `${fmtEur(computeNetWorth(st, winId))} patrimoine`,
      detail: ranked.slice(0, 4).map((r) => `${r.name}: ${r.bankrupt ? "💀" : fmtEur(r.worth)}`).join(" • "),
      sortValue: computeNetWorth(st, winId)
    });
  }

  // --- MODALES DYNAMIQUES (INSPECTEUR / CONSTRUIRE / ÉCHANGE) ---
  function renderDynModal() {
    const st = latestState;
    if (!st || st.phase !== "playing") { closeDynModal(); return; }

    if (inspectSqIdx !== null) {
      const sq = BOARD[inspectSqIdx];
      const pr = st.properties?.[String(sq.i)];
      const ownerP = pr?.owner ? st.players?.[pr.owner] : null;
      const gCol = sq.group ? GROUP_COLORS[sq.group]?.hex : "#334155";
      const isMineAndMyTurn = pr?.owner === ctx.myId && st.turnPlayerId === ctx.myId;
      const bChk = isMineAndMyTurn ? canBuildOn(st, ctx.myId, sq.i) : { ok: false };
      const sChk = isMineAndMyTurn ? canSellBuildOn(st, ctx.myId, sq.i) : { ok: false };

      let rentHtml = "";
      if (sq.type === "prop") {
        const curL = pr?.owner ? (pr.level || 0) : -1;
        rentHtml = `
          <div class="mp-rent-table">
            ${sq.rents.map((r, l) => `
              <div class="mp-rent-row ${curL === l ? "cur" : ""}">
                <span>${l === 0 ? "Terrain nu (×2 si monopole)" : `${levelBadge(l)} ${levelLabel(l)}`}</span>
                <strong>${fmtEur(r)}</strong>
              </div>
            `).join("")}
          </div>
          <div style="font-size:0.76rem;color:#94a3b8;display:flex;justify-content:space-between;">
            <span>Maison / 1ᵉʳ Hôtel : <strong>${fmtEur(sq.build)}</strong></span>
            <span>2ᵉ & 3ᵉ Hôtels : <strong>${fmtEur(sq.hotelBuild)}</strong></span>
          </div>
        `;
      } else if (sq.type === "rail") {
        rentHtml = `<div class="mp-rent-table">
          <div class="mp-rent-row"><span>1 Ravito possédé</span><strong>25 €</strong></div>
          <div class="mp-rent-row"><span>2 Ravitos possédés</span><strong>50 €</strong></div>
          <div class="mp-rent-row"><span>3 Ravitos possédés</span><strong>100 €</strong></div>
          <div class="mp-rent-row"><span>4 Ravitos possédés</span><strong>200 €</strong></div>
        </div>`;
      } else if (sq.type === "util") {
        rentHtml = `<div class="mp-rent-table">
          <div class="mp-rent-row"><span>1 service possédé</span><strong>4 × les dés</strong></div>
          <div class="mp-rent-row"><span>2 services possédés</span><strong>10 × les dés</strong></div>
        </div>`;
      } else {
        rentHtml = `<p class="subtitle" style="text-align:center;">Case spéciale du plateau Monopoly D+.</p>`;
      }

      dynBox.innerHTML = `
        <div class="mp-deed-head" style="--gc:${gCol};">
          <div style="font-size:0.72rem;font-weight:800;opacity:0.85;">${sq.group ? GROUP_COLORS[sq.group].name.toUpperCase() : "CASE SPÉCIALE"}</div>
          <h3 style="margin:2px 0 0;font-size:1.18rem;">${sq.icon || ""} ${ctx.esc(sq.name)}</h3>
          ${sq.price ? `<div style="font-size:0.86rem;font-weight:900;margin-top:3px;">Prix : ${fmtEur(sq.price)} • Hypothèque : ${fmtEur(sq.price / 2)}</div>` : ""}
        </div>

        <div style="text-align:center;font-size:0.84rem;font-weight:800;">
          ${ownerP
            ? `Propriétaire : <strong style="color:${ownerP.color};">${TOKEN_BY_ID[ownerP.token]?.icon || ""} ${ctx.esc(ownerP.name)}</strong> ${pr.mortgaged ? "🔒 (HYPOTHÉQUÉE)" : ""}`
            : (sq.price ? `<span style="color:#4ade80;">Terrain libre à l'achat</span>` : "")}
        </div>

        ${rentHtml}

        ${isMineAndMyTurn && sq.price ? `
          <div class="mp-row" style="justify-content:center;padding-top:4px;">
            ${sq.type === "prop" ? `
              <button type="button" id="mp-d-build" class="btn-primary btn-mini" ${bChk.ok ? "" : "disabled"} title="${bChk.why || ""}">
                🏗️ Construire ${bChk.ok ? `(${fmtEur(bChk.cost)})` : ""}
              </button>
              <button type="button" id="mp-d-sell" class="btn-ghost btn-mini" ${sChk.ok ? "" : "disabled"}>
                🔨 Vendre bâtiment ${sChk.ok ? `(+${fmtEur(sChk.refund)})` : ""}
              </button>
            ` : ""}
            <button type="button" id="mp-d-mort" class="btn-ghost btn-mini">
              ${pr.mortgaged ? `🔓 Lever hypothèque (-${fmtEur(sq.price * 0.55)})` : `🏦 Hypothéquer (+${fmtEur(sq.price / 2)})`}
            </button>
          </div>
          ${sq.type === "prop" && !bChk.ok && bChk.why ? `<small style="text-align:center;color:#94a3b8;">💡 ${ctx.esc(bChk.why)}</small>` : ""}
        ` : ""}

        <button type="button" id="mp-dyn-close" class="btn-ghost">Fermer</button>
      `;

      dynBox.querySelector("#mp-d-build")?.addEventListener("click", () => actionBuild(sq.i));
      dynBox.querySelector("#mp-d-sell")?.addEventListener("click", () => actionSellBuild(sq.i));
      dynBox.querySelector("#mp-d-mort")?.addEventListener("click", () => actionToggleMortgage(sq.i));
      dynBox.querySelector("#mp-dyn-close")?.addEventListener("click", closeDynModal);
      dynModal.classList.remove("hidden");
      return;
    }

    if (manageOpen) {
      const myProps = getOwnedPropsOf(st, ctx.myId);
      dynBox.innerHTML = `
        <div class="mp-topbar">
          <h3 style="margin:0;color:#ffb703;">🏗️ Gérer mes Propriétés (${fmtEur(st.players?.[ctx.myId]?.cash)})</h3>
          <button type="button" id="mp-dyn-close" class="btn-ghost btn-mini">✕ Fermer</button>
        </div>
        ${myProps.length === 0 ? `<p class="subtitle">Tu ne possèdes aucune propriété pour le moment.</p>` : `
          <div style="display:flex;flex-direction:column;gap:7px;">
            ${myProps.map((item) => {
              const gc = GROUP_COLORS[item.sq.group]?.hex || "#64748b";
              const bChk = canBuildOn(st, ctx.myId, item.idx);
              const sChk = canSellBuildOn(st, ctx.myId, item.idx);
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border-left:4px solid ${gc};">
                  <div>
                    <div style="font-weight:900;font-size:0.86rem;">${ctx.esc(item.sq.name)} ${item.mortgaged ? "🔒" : levelBadge(item.level)}</div>
                    <small style="color:#94a3b8;">Loyer actuel : <strong>${fmtEur(computeRent(st, item.idx, 7))}</strong></small>
                  </div>
                  <div class="mp-row" style="gap:5px;">
                    ${item.sq.type === "prop" ? `
                      <button type="button" class="mp-chip ${bChk.ok ? "active" : ""}" data-mg-b="${item.idx}" ${bChk.ok ? "" : "disabled"} title="${bChk.why || ""}">
                        +${item.level >= 4 ? "🏨" : "🏠"} ${bChk.ok ? fmtEur(bChk.cost) : ""}
                      </button>
                      ${(item.level || 0) > 0 ? `<button type="button" class="mp-chip" data-mg-s="${item.idx}" ${sChk.ok ? "" : "disabled"}>🔨 +${sChk.refund || 0}€</button>` : ""}
                    ` : ""}
                    <button type="button" class="mp-chip" data-mg-m="${item.idx}">
                      ${item.mortgaged ? `🔓 -${Math.round(item.sq.price * 0.55)}€` : `🏦 +${Math.round(item.sq.price / 2)}€`}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `}
      `;
      dynBox.querySelector("#mp-dyn-close")?.addEventListener("click", closeDynModal);
      dynBox.querySelectorAll("[data-mg-b]").forEach((b) => b.addEventListener("click", () => actionBuild(Number(b.dataset.mgB))));
      dynBox.querySelectorAll("[data-mg-s]").forEach((b) => b.addEventListener("click", () => actionSellBuild(Number(b.dataset.mgS))));
      dynBox.querySelectorAll("[data-mg-m]").forEach((b) => b.addEventListener("click", () => actionToggleMortgage(Number(b.dataset.mgM))));
      dynModal.classList.remove("hidden");
      return;
    }

    if (tradeOpen) {
      const others = aliveOrder(st).filter((pid) => pid !== ctx.myId).map((pid) => st.players[pid]);
      if (!tradeDraft.toId || !others.some((o) => o.id === tradeDraft.toId)) {
        tradeDraft.toId = others[0]?.id || "";
        tradeDraft.askProps = [];
      }
      const myProps = getOwnedPropsOf(st, ctx.myId).filter((p) => (p.level || 0) === 0);
      const theirProps = tradeDraft.toId ? getOwnedPropsOf(st, tradeDraft.toId).filter((p) => (p.level || 0) === 0) : [];

      dynBox.innerHTML = `
        <div class="mp-topbar">
          <h3 style="margin:0;color:#c084fc;">🤝 Proposer un Échange</h3>
          <button type="button" id="mp-dyn-close" class="btn-ghost btn-mini">✕ Fermer</button>
        </div>

        <div class="mp-row">
          <strong style="font-size:0.82rem;color:#94a3b8;">Avec :</strong>
          ${others.map((o) => `
            <button type="button" class="mp-chip ${tradeDraft.toId === o.id ? "active" : ""}" data-tr-to="${o.id}">
              ${TOKEN_BY_ID[o.token]?.icon || ""} ${ctx.esc(o.name)} (${fmtEur(o.cash)})
            </button>
          `).join("")}
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.04);">
            <strong style="font-size:0.8rem;color:#4ade80;">Tu donnes :</strong>
            <div class="mp-row" style="margin:6px 0;">
              ${myProps.length > 0 ? myProps.map((p) => `
                <button type="button" class="mp-chip ${tradeDraft.giveProps.includes(p.idx) ? "active" : ""}" style="border-top:3px solid ${GROUP_COLORS[p.sq.group]?.hex || "#fff"};" data-tr-gp="${p.idx}">
                  ${ctx.esc(p.sq.short)}
                </button>
              `).join("") : `<small style="color:#64748b;">Aucun terrain nu</small>`}
            </div>
            <label style="font-size:0.75rem;color:#94a3b8;">Cash offert (€) :</label>
            <input id="mp-tr-gc" type="number" min="0" max="${st.players[ctx.myId]?.cash || 0}" step="50" value="${tradeDraft.giveCash}" />
          </div>

          <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.04);">
            <strong style="font-size:0.8rem;color:#facc15;">Tu demandes :</strong>
            <div class="mp-row" style="margin:6px 0;">
              ${theirProps.length > 0 ? theirProps.map((p) => `
                <button type="button" class="mp-chip ${tradeDraft.askProps.includes(p.idx) ? "active" : ""}" style="border-top:3px solid ${GROUP_COLORS[p.sq.group]?.hex || "#fff"};" data-tr-ap="${p.idx}">
                  ${ctx.esc(p.sq.short)}
                </button>
              `).join("") : `<small style="color:#64748b;">Aucun terrain nu</small>`}
            </div>
            <label style="font-size:0.75rem;color:#94a3b8;">Cash demandé (€) :</label>
            <input id="mp-tr-ac" type="number" min="0" max="${st.players[tradeDraft.toId]?.cash || 0}" step="50" value="${tradeDraft.askCash}" />
          </div>
        </div>

        <button type="button" id="mp-tr-send" class="btn-primary">🤝 ENVOYER LA PROPOSITION</button>
      `;

      dynBox.querySelector("#mp-dyn-close")?.addEventListener("click", closeDynModal);
      dynBox.querySelectorAll("[data-tr-to]").forEach((b) => b.addEventListener("click", () => {
        tradeDraft.toId = b.dataset.trTo;
        tradeDraft.askProps = [];
        renderDynModal();
      }));
      dynBox.querySelectorAll("[data-tr-gp]").forEach((b) => b.addEventListener("click", () => {
        const i = Number(b.dataset.trGp);
        tradeDraft.giveProps = tradeDraft.giveProps.includes(i) ? tradeDraft.giveProps.filter((x) => x !== i) : [...tradeDraft.giveProps, i];
        renderDynModal();
      }));
      dynBox.querySelectorAll("[data-tr-ap]").forEach((b) => b.addEventListener("click", () => {
        const i = Number(b.dataset.trAp);
        tradeDraft.askProps = tradeDraft.askProps.includes(i) ? tradeDraft.askProps.filter((x) => x !== i) : [...tradeDraft.askProps, i];
        renderDynModal();
      }));
      dynBox.querySelector("#mp-tr-gc")?.addEventListener("input", (e) => { tradeDraft.giveCash = Number(e.target.value) || 0; });
      dynBox.querySelector("#mp-tr-ac")?.addEventListener("input", (e) => { tradeDraft.askCash = Number(e.target.value) || 0; });
      dynBox.querySelector("#mp-tr-send")?.addEventListener("click", sendTradeOffer);
      dynModal.classList.remove("hidden");
      return;
    }

    dynModal.classList.add("hidden");
  }

  // --- PILOTAGE DES BOTS IA (LANCENT EUX AUSSI LES VRAIS DÉS 3D SUR LE PLATEAU !) ---
  function scheduleBotTurnIfNeeded(st) {
    clearTimeout(botTimer);
    if (!ctx.isHost() || !st || st.phase !== "playing") return;
    if (st.activeThrow || dice3d.isOpen() || hopAnimRunning) return;

    if (st.pendingTrade && st.players?.[st.pendingTrade.toId]?.isBot) {
      botTimer = setTimeout(() => {
        const tr = latestState?.pendingTrade;
        if (!tr) return;
        const valGive = (tr.giveCash || 0) + (tr.giveProps || []).reduce((s, i) => s + (BOARD[i]?.price || 0), 0);
        const valAsk = (tr.askCash || 0) + (tr.askProps || []).reduce((s, i) => s + (BOARD[i]?.price || 0), 0);
        respondTrade(valGive >= valAsk * 1.1, true);
      }, 900);
      return;
    }

    const curP = st.players?.[st.turnPlayerId];
    if (!curP || !curP.isBot || curP.bankrupt) return;

    botTimer = setTimeout(() => {
      const s = latestState;
      if (!s || s.phase !== "playing" || s.turnPlayerId !== curP.id || s.activeThrow || hopAnimRunning || dice3d.isOpen()) return;
      const bp = s.players[curP.id];

      if (s.turnStep === "roll") {
        if (bp.inJail && (bp.jailCards || 0) > 0) { actionPayJail(true, true); return; }
        if (bp.inJail && bp.cash >= 350) { actionPayJail(false, true); return; }

        const botThrow = {
          ...makeRandomDiceThrow(2, bp.name, bp.color),
          playerId: bp.id,
          ts: serverNow()
        };
        const boardEl = root.querySelector("#mp-board-wrap");
        if (boardEl) dice3d.attach(boardEl);
        ctx.updateData("", { activeThrow: botThrow });
        dice3d.playThrow(botThrow, {
          title: `🎲 🤖 ${bp.name} lance les dés...`,
          onComplete: () => applyRollOutcome(botThrow, true)
        });
      } else if (s.turnStep === "buy") {
        const sq = BOARD[bp.pos];
        actionBuyCurrent(bp.cash >= sq.price + 120, true);
      } else if (s.turnStep === "debt") {
        const d = s.pendingDebt;
        if (bp.cash >= d.amount) { actionPayDebt(true); return; }
        const owned = getOwnedPropsOf(s, bp.id);
        const sellable = owned.find((it) => canSellBuildOn(s, bp.id, it.idx).ok);
        if (sellable) { actionSellBuild(sellable.idx, true); return; }
        const mort = owned.find((it) => !it.mortgaged && (it.level || 0) === 0);
        if (mort) { actionToggleMortgage(mort.idx, true); return; }
        actionBankrupt(true);
      } else if (s.turnStep === "end") {
        const buildable = getOwnedPropsOf(s, bp.id).find((it) => {
          const chk = canBuildOn(s, bp.id, it.idx);
          return chk.ok && bp.cash >= chk.cost + 220;
        });
        if (buildable) { actionBuild(buildable.idx, true); return; }
        actionEndTurn(true);
      }
    }, 950);
  }

  // --- CARTE D'UN JOUEUR AUTOUR DE LA TABLE ---
  function renderPlayerSeatCard(st, pid, isEnded) {
    const p = st.players?.[pid];
    if (!p) return "";
    const tok = TOKEN_BY_ID[p.token]?.icon || "🎩";
    const owned = getOwnedPropsOf(st, pid);
    const handCount = owned.length + (p.jailCards || 0);
    const isCur = pid === st.turnPlayerId && !isEnded;
    const seatOrderNum = (st.order || []).indexOf(pid) + 1;
    const sqHere = BOARD[p.pos];

    return `
      <div class="mp-pcard ${isCur ? "cur" : ""} ${p.bankrupt ? "bankrupt" : ""}" style="--pc:${p.color};" data-seat-id="${pid}">
        <div class="mp-pcard-top">
          <div class="mp-row" style="gap:6px;min-width:0;">
            <span class="mp-seat-num">#${seatOrderNum}</span>
            ${avatarHTML(p, 26)}
            <span style="font-size:1.18rem;line-height:1;">${tok}</span>
            <div style="min-width:0;">
              <div style="font-weight:900;font-size:0.84rem;color:${p.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:115px;">
                ${ctx.esc(p.name)} ${p.isBot ? "🤖" : ""}
              </div>
              <div style="font-size:0.66rem;color:#94a3b8;">
                ${p.bankrupt ? "💀 Faillite" : `${p.inJail ? "⛓️ Prison" : `📍 ${ctx.esc(sqHere?.short || "")}`}`}
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div class="mp-pcard-cash ${p.cash < 150 ? "low" : ""}">${fmtEur(p.cash)}</div>
            ${isCur ? `<span class="mp-turn-tag">SON TOUR</span>` : ""}
          </div>
        </div>

        <div class="mp-hand-meta">
          <span>🃏 ${handCount} carte${handCount > 1 ? "s" : ""}</span>
          <span>• 🏠 ${owned.length}</span>
          ${(p.jailCards || 0) > 0 ? `<span style="color:#4ade80;">• 🔑×${p.jailCards}</span>` : ""}
        </div>

        ${owned.length > 0 ? `
          <div class="mp-mini-cards">
            ${owned.map((item) => `
              <button type="button" class="mp-prop-pill ${item.mortgaged ? "mort" : ""}"
                      style="--gc:${GROUP_COLORS[item.sq.group]?.hex || "#fff"};"
                      data-inspect="${item.idx}" title="Cliquer pour voir le loyer">
                <span>${ctx.esc(item.sq.short)}</span>
                ${item.level > 0 ? `<span>${levelBadge(item.level)}</span>` : ""}
              </button>
            `).join("")}
          </div>
        ` : `<small style="font-size:0.66rem;color:#64748b;">Aucune carte encore</small>`}
      </div>
    `;
  }

  // --- RENDU PRINCIPAL ---
  function render() {
    const st = latestState;
    const isHost = ctx.isHost();

    // =========================================================
    // PHASE 1 : LOBBY FERMÉ + CHOIX DES PIONS RIGOLOS
    // =========================================================
    if (!st || !st.phase || st.phase === "setup") {
      clearTimeout(botTimer);
      clearTimeout(staleThrowTimer);
      stopHopAnimation();
      dice3d.hide();
      closeDynModal();

      const humans = Object.values(ctx.getPlayers());
      const picks = st?.picks || {};
      const myToken = picks[ctx.myId] || "";
      const takenByOther = new Map();
      humans.forEach((p) => {
        if (p.id !== ctx.myId && picks[p.id]) takenByOther.set(picks[p.id], p.name);
      });
      const totalWithBots = humans.length + (cfgBots > 0 ? cfgBots : (humans.length < 2 ? 2 : 0));

      root.innerHTML = `
        <div class="card mp-card">
          <div class="mp-topbar">
            <div>
              <strong style="color:#ffb703;font-size:1.12rem;">🎩 MONOPOLY D+ — DÉS 3D & 3 HÔTELS</strong>
              <div style="font-size:0.78rem;color:#94a3b8;">Tout le monde doit être prêt au départ ! Choisis ton pion avant que l'hôte lance la table.</div>
            </div>
            <div class="mp-row">
              <button type="button" id="mp-fs-btn" class="btn-ghost btn-mini">⛶ Plein écran</button>
              <button type="button" id="mp-btn-rules" class="mp-info-btn" title="Règles exactes">i</button>
            </div>
          </div>

          <h3 style="margin:0;color:#38bdf8;font-size:0.94rem;">1. Choisis ton pion rigolo (${humans.length} joueur${humans.length > 1 ? "s" : ""} autour de la table)</h3>

          <div class="mp-token-grid">
            ${TOKENS.map((t) => {
              const isMine = myToken === t.id;
              const otherName = takenByOther.get(t.id);
              return `
                <button type="button" class="mp-token-btn ${isMine ? "mine" : ""} ${otherName ? "taken" : ""}" data-tok="${t.id}" ${otherName ? "disabled" : ""}>
                  <span class="mp-token-icon">${t.icon}</span>
                  <strong style="font-size:0.8rem;">${t.name}</strong>
                  <small style="font-size:0.68rem;color:${isMine ? "#4ade80" : "#94a3b8"};">
                    ${isMine ? "✓ TON PION" : (otherName ? `Pris (${ctx.esc(otherName)})` : "Libre")}
                  </small>
                </button>
              `;
            }).join("")}
          </div>

          <div class="mp-row" style="padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.04);">
            <strong style="font-size:0.78rem;color:#ffb703;">👥 À table :</strong>
            ${humans.map((p) => `
              <span style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:99px;background:rgba(255,255,255,0.08);font-size:0.78rem;font-weight:800;">
                ${avatarHTML(p, 20)}
                <span style="color:${p.color};">${ctx.esc(p.name)}</span>
                <span>${TOKEN_BY_ID[picks[p.id]]?.icon || "⏳"}</span>
              </span>
            `).join("")}
          </div>

          ${isHost ? `
            <div class="mp-row" style="justify-content:space-between;padding:10px 12px;border-radius:12px;background:rgba(8,12,24,0.9);border:1px solid rgba(255,255,255,0.12);">
              <div class="mp-row">
                <strong style="font-size:0.78rem;color:#ffb703;">💵 Cash départ :</strong>
                ${[1500, 2000, 3000].map((v) => `<button type="button" class="mp-chip ${cfgStartCash === v ? "active" : ""}" data-cash="${v}">${fmtEur(v)}</button>`).join("")}
              </div>
              <div class="mp-row">
                <strong style="font-size:0.78rem;color:#ffb703;">💰 Cagnotte :</strong>
                ${[0, 200, 500].map((v) => `<button type="button" class="mp-chip ${cfgStartPot === v ? "active" : ""}" data-pot="${v}">${fmtEur(v)}</button>`).join("")}
              </div>
              <div class="mp-row">
                <strong style="font-size:0.78rem;color:#ffb703;">🤖 Bots :</strong>
                ${[0, 1, 2, 3].map((b) => `<button type="button" class="mp-chip ${cfgBots === b ? "active" : ""}" data-bots="${b}">${b === 0 ? "Auto" : `+${b}`}</button>`).join("")}
              </div>
            </div>

            <button type="button" id="mp-launch" class="btn-primary" style="background:linear-gradient(135deg,#22c55e,#eab308,#ef4444);">
              🎩 LANCER LE MONOPOLY D+ (${totalWithBots} JOUEURS • DÉS 3D SUR PLATEAU)
            </button>
          ` : `<p class="hint" style="text-align:center;">Choisis ton pion ci-dessus ! En attente de l'hôte (👑)...</p>`}
        </div>
      `;

      root.querySelector("#mp-fs-btn")?.addEventListener("click", toggleFullscreen);
      root.querySelector("#mp-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
      root.querySelectorAll("[data-tok]").forEach((btn) => {
        btn.addEventListener("click", () => ctx.setData(`picks/${ctx.myId}`, btn.dataset.tok));
      });
      if (isHost) {
        root.querySelectorAll("[data-cash]").forEach((b) => b.addEventListener("click", () => { cfgStartCash = Number(b.dataset.cash); render(); }));
        root.querySelectorAll("[data-pot]").forEach((b) => b.addEventListener("click", () => { cfgStartPot = Number(b.dataset.pot); render(); }));
        root.querySelectorAll("[data-bots]").forEach((b) => b.addEventListener("click", () => { cfgBots = Number(b.dataset.bots); render(); }));
        root.querySelector("#mp-launch")?.addEventListener("click", startGame);
      }
      return;
    }

    // =========================================================
    // PHASE 2 & 3 : TABLE EN DIRECT (JOUEURS AUTOUR DU PLATEAU)
    // =========================================================
    const isEnded = st.phase === "ended";
    if (isEnded) publishWinScore(st);

    // Détection d'un nouveau déplacement à animer case par case !
    let newMoveToAnimate = null;
    if (st.lastMove?.id && st.lastMove.id !== lastMoveAnimId) {
      lastMoveAnimId = st.lastMove.id;
      if (serverNow() - (st.lastMove.ts || 0) < 9000) {
        newMoveToAnimate = st.lastMove;
        visualPosOverrides[st.lastMove.playerId] = st.lastMove.fromPos;
      }
    }

    // Détection d'un nouveau lot de transferts d'argent à faire voler !
    let newTransferBatch = null;
    if (st.transferBatch?.id && st.transferBatch.id !== lastTransferBatchId) {
      lastTransferBatchId = st.transferBatch.id;
      if (serverNow() - (st.transferBatch.ts || 0) < 9000) {
        newTransferBatch = st.transferBatch;
      }
    }

    const curPid = st.turnPlayerId;
    const curP = st.players?.[curPid];
    const amTurn = !isEnded && myTurnAllowed(st);
    const curSq = curP ? BOARD[curP.pos] : BOARD[0];
    const isRollingNow = Boolean(st.activeThrow);

    // Ordre de passage visuel en haut
    const orderBarHtml = (st.order || []).map((pid, idx) => {
      const p = st.players?.[pid];
      if (!p) return "";
      const isCur = pid === curPid && !isEnded;
      const arrow = idx < st.order.length - 1 ? `<span class="mp-order-arrow">➔</span>` : "";
      return `
        <span class="mp-order-pill ${isCur ? "cur" : ""} ${p.bankrupt ? "dead" : ""}">
          <span>${idx + 1}.</span>
          <span>${TOKEN_BY_ID[p.token]?.icon || "🎩"}</span>
          <span style="color:${p.color};">${ctx.esc(p.name)}</span>
          ${isCur ? "<span>🎯</span>" : ""}
        </span>${arrow}
      `;
    }).join("");

    // Répartition des joueurs tout autour de la table
    const seats = computeTableSeats(st.order || [], ctx.myId);
    const hasSideSeats = seats.left.length > 0 || seats.right.length > 0;

    // 40 cases du plateau (avec position visuelle override si un pion s'apprête à sautiller)
    const activeDisplayPos = curP && !curP.bankrupt
      ? (visualPosOverrides[curPid] !== undefined ? visualPosOverrides[curPid] : curP.pos)
      : -1;

    const squaresHtml = BOARD.map((sq) => {
      const { r, c, side } = posToGrid(sq.i);
      const pr = st.properties?.[String(sq.i)];
      const ownerP = pr?.owner ? st.players?.[pr.owner] : null;
      const gCol = sq.group ? GROUP_COLORS[sq.group]?.hex : null;
      const playersHere = aliveOrder(st)
        .filter((pid) => {
          const dispPos = visualPosOverrides[pid] !== undefined ? visualPosOverrides[pid] : st.players[pid].pos;
          return dispPos === sq.i;
        })
        .map((pid) => st.players[pid]);

      let inner = "";
      if (side === "corner") {
        inner = `
          <div style="font-size:clamp(1.05rem,2.1vw,1.6rem);line-height:1;">${sq.icon}</div>
          <div class="mp-sq-name" style="color:#ffb703;">${sq.short}</div>
        `;
      } else {
        inner = `
          ${sq.type === "prop" ? `<div class="mp-band" style="background:${gCol};">${levelBadge(pr?.level)}</div>` : `<div style="font-size:clamp(0.82rem,1.4vw,1.1rem);margin-top:2px;">${sq.icon || ""}</div>`}
          <div class="mp-sq-name">${sq.short}</div>
          <div class="mp-sq-price">${sq.price ? `${sq.price}€` : (sq.amount ? `-${sq.amount}€` : "")}</div>
        `;
      }

      const tokHtml = `
        <div class="mp-sq-tokens" data-sq-tokens="${sq.i}">
          ${playersHere.map((pl) => `
            <span class="mp-board-tok ${pl.id === curPid && !isEnded ? "cur" : ""}"
                  data-token-pid="${pl.id}"
                  style="--ptc:${pl.color};"
                  title="${ctx.esc(pl.name)}${pl.inJail ? " (En Prison)" : ""}">
              ${TOKEN_BY_ID[pl.token]?.icon || "🎩"}
            </span>
          `).join("")}
        </div>
      `;

      const ownerMark = ownerP
        ? `<span class="mp-owner-dot" style="background:${ownerP.color};" title="Propriété de ${ctx.esc(ownerP.name)}"></span>`
        : "";

      return `
        <div class="mp-sq ${side === "corner" ? "corner" : ""} ${pr?.mortgaged ? "mortgaged" : ""} ${activeDisplayPos === sq.i ? "active-pos" : ""}"
             style="grid-row:${r};grid-column:${c};${ownerP ? `box-shadow:inset 0 0 0 2px ${ownerP.color}88;` : ""}"
             data-inspect="${sq.i}">
          ${inner}
          ${ownerMark}
          ${tokHtml}
        </div>
      `;
    }).join("");

    // Bloc d'action central
    let centerActionHtml = "";
    if (isEnded) {
      const winP = st.winnerId ? st.players?.[st.winnerId] : null;
      centerActionHtml = `
        <div class="mp-turn-banner" style="--tc:#ffb703;">
          <div style="font-size:2rem;">🏆</div>
          <strong style="color:#ffb703;font-size:1.05rem;">VICTOIRE DE ${ctx.esc(winP?.name?.toUpperCase() || "?")} !</strong>
          <small style="color:#cbd5e1;">Patrimoine : ${fmtEur(computeNetWorth(st, st.winnerId))}</small>
          ${isHost ? `
            <div class="mp-row" style="justify-content:center;">
              <button type="button" id="mp-replay" class="btn-primary btn-mini">🔄 Rejouer</button>
              <button type="button" id="mp-to-setup" class="btn-ghost btn-mini">⚙️ Changer pions</button>
            </div>
          ` : ""}
        </div>
      `;
    } else if (curP) {
      const curTok = TOKEN_BY_ID[curP.token]?.icon || "🎩";
      let btns = "";

      if (isRollingNow) {
        btns = `<div style="font-size:0.82rem;color:#facc15;font-weight:900;">🎲 ${ctx.esc(curP.name)} lance les dés 3D sur le plateau...</div>`;
      } else if (amTurn) {
        if (st.turnStep === "roll") {
          if (curP.inJail) {
            btns = `
              <div class="mp-row" style="justify-content:center;">
                <button type="button" id="mp-act-roll" class="btn-primary btn-mini">🎲 Lancer 3D — Double (${(curP.jailTurns || 0) + 1}/3)</button>
                <button type="button" id="mp-act-jailpay" class="btn-ghost btn-mini" ${curP.cash >= 50 ? "" : "disabled"}>💸 Caution 50 €</button>
                ${(curP.jailCards || 0) > 0 ? `<button type="button" id="mp-act-jailcard" class="btn-ghost btn-mini" style="border-color:#22c55e;color:#86efac;">🔑 Carte</button>` : ""}
              </div>
            `;
          } else {
            btns = `
              <div class="mp-row" style="justify-content:center;">
                <button type="button" id="mp-act-roll" class="btn-primary" style="background:linear-gradient(135deg,#facc15,#fb5607);color:#090b14;">🎲 LANCER LES 2 DÉS (3D)</button>
                <button type="button" id="mp-act-manage" class="btn-ghost btn-mini">🏗️ Gérer</button>
                <button type="button" id="mp-act-trade" class="btn-ghost btn-mini" style="border-color:#c084fc;color:#e9d5ff;">🤝 Échanger</button>
              </div>
            `;
          }
        } else if (st.turnStep === "buy") {
          btns = `
            <div style="font-size:0.8rem;color:#e2e8f0;font-weight:800;">${ctx.esc(curSq.name)} est libre (${fmtEur(curSq.price)}) !</div>
            <div class="mp-row" style="justify-content:center;">
              <button type="button" id="mp-act-buy" class="btn-primary btn-mini" style="background:linear-gradient(135deg,#16a34a,#22c55e);">💰 Acheter (${fmtEur(curSq.price)})</button>
              <button type="button" id="mp-act-skipbuy" class="btn-ghost btn-mini">⏭️ Passer</button>
            </div>
          `;
        } else if (st.turnStep === "debt" && st.pendingDebt) {
          const canPay = curP.cash >= st.pendingDebt.amount;
          btns = `
            <div style="font-size:0.78rem;color:#fca5a5;font-weight:900;">🚨 DETTE : ${fmtEur(st.pendingDebt.amount)} (${ctx.esc(st.pendingDebt.reason)})</div>
            <div class="mp-row" style="justify-content:center;">
              <button type="button" id="mp-act-paydebt" class="btn-primary btn-mini" ${canPay ? "" : "disabled"}>💸 Payer ${fmtEur(st.pendingDebt.amount)}</button>
              <button type="button" id="mp-act-manage" class="btn-ghost btn-mini">🏗️ Vendre / Hypothéquer</button>
              <button type="button" id="mp-act-bankrupt" class="btn-ghost btn-mini" style="border-color:#ef4444;color:#fca5a5;">💀 Faillite</button>
            </div>
          `;
        } else if (st.turnStep === "end") {
          btns = `
            <div class="mp-row" style="justify-content:center;">
              <button type="button" id="mp-act-end" class="btn-primary btn-mini" style="background:linear-gradient(135deg,#0ea5e9,#22c55e);">
                ${st.canRollAgain && !curP.inJail ? "⚡ DOUBLE — RELANCER !" : "▶ FIN DE TOUR"}
              </button>
              <button type="button" id="mp-act-manage" class="btn-ghost btn-mini">🏗️ Construire</button>
              <button type="button" id="mp-act-trade" class="btn-ghost btn-mini" style="border-color:#c084fc;color:#e9d5ff;">🤝 Échanger</button>
            </div>
          `;
        }
      } else {
        btns = `<div style="font-size:0.78rem;color:#94a3b8;font-weight:700;">${curP.isBot ? "🤖 Le Bot réfléchit..." : `⏳ En attente de ${ctx.esc(curP.name)}...`}</div>`;
      }

      const tr = st.pendingTrade;
      let tradeBanner = "";
      if (tr) {
        const pf = st.players[tr.fromId], pt = st.players[tr.toId];
        const gNames = (tr.giveProps || []).map((i) => BOARD[i]?.short).join(", ");
        const aNames = (tr.askProps || []).map((i) => BOARD[i]?.short).join(", ");
        tradeBanner = `
          <div style="width:100%;padding:7px;border-radius:9px;background:rgba(168,85,247,0.2);border:1.5px solid #c084fc;font-size:0.75rem;">
            <strong>🤝 ${ctx.esc(pf?.name || "")} ⇄ ${ctx.esc(pt?.name || "")}</strong><br/>
            <span>Donne : ${gNames || "—"} ${tr.giveCash ? `+ ${fmtEur(tr.giveCash)}` : ""} • Demande : ${aNames || "—"} ${tr.askCash ? `+ ${fmtEur(tr.askCash)}` : ""}</span>
            ${tr.toId === ctx.myId ? `
              <div class="mp-row" style="justify-content:center;margin-top:5px;">
                <button type="button" id="mp-tr-yes" class="btn-primary btn-mini">✅ Accepter</button>
                <button type="button" id="mp-tr-no" class="btn-ghost btn-mini">❌ Refuser</button>
              </div>
            ` : (tr.fromId === ctx.myId ? `<div style="margin-top:4px;"><button type="button" id="mp-tr-no" class="btn-ghost btn-mini">Annuler</button></div>` : "")}
          </div>
        `;
      }

      centerActionHtml = `
        <div class="mp-turn-banner" style="--tc:${curP.color};">
          <div style="font-size:0.82rem;font-weight:900;color:${curP.color};">
            ${curTok} TOUR DE ${ctx.esc(curP.name.toUpperCase())} ${curP.inJail ? "⛓️ (PRISON)" : ""}
          </div>
          ${btns}
          ${tradeBanner}
        </div>
      `;
    }

    const lt = st.lastTransfer;
    const transferHtml = lt ? `
      <div class="mp-transfer-box ${lt.tier}">
        ${lt.tier === "heist" ? `<div style="font-size:0.68rem;font-weight:900;color:#fca5a5;letter-spacing:1px;">🚨 SOMME ASTRONOMIQUE ! 🚨</div>` : ""}
        <div class="mp-transfer-flow">
          <span style="color:${lt.fromColor};">${ctx.esc(lt.fromName)}</span>
          <span style="color:#94a3b8;">──►</span>
          <span class="mp-transfer-amt">💸 ${fmtEur(lt.amount)}</span>
          <span style="color:#94a3b8;">──►</span>
          <span style="color:${lt.toColor};">${ctx.esc(lt.toName)}</span>
        </div>
        <div style="font-size:0.68rem;color:#cbd5e1;margin-top:1px;">${ctx.esc(lt.reason)}</div>
      </div>
    ` : `<div class="mp-transfer-box"><small style="color:#94a3b8;">Les billets & gros loyers voleront ici en direct 💸</small></div>`;

    root.innerHTML = `
      <div class="card mp-card" style="padding:10px 12px;">
        <div class="mp-topbar">
          <div class="mp-row">
            <strong style="color:#ffb703;font-size:1rem;">🎩 Monopoly D+</strong>
            ${!st.players?.[ctx.myId] ? `<span class="role-badge" style="color:#7dd3fc;">👀 SPECTATEUR</span>` : ""}
          </div>
          <div class="mp-row">
            <button type="button" id="mp-fs-btn" class="btn-ghost btn-mini">⛶ ${document.fullscreenElement === shellEl ? "Quitter plein écran" : "Plein écran"}</button>
            <button type="button" id="mp-btn-rules" class="mp-info-btn" title="Règles exactes">i</button>
            ${isHost && !isEnded ? `<button type="button" id="mp-close-worth" class="btn-ghost btn-mini">🏆 Clôturer</button>` : ""}
            ${isHost ? `<button type="button" id="mp-top-setup" class="btn-ghost btn-mini">⚙️ Lobby</button>` : ""}
          </div>
        </div>

        <div class="mp-order-bar">
          <span style="font-size:0.72rem;font-weight:900;color:#94a3b8;">ORDRE :</span>
          ${orderBarHtml}
        </div>

        <div class="mp-table-grid ${hasSideSeats ? "" : "no-sides"}">
          ${seats.top.length > 0 ? `<div class="mp-seat-top">${seats.top.map((pid) => renderPlayerSeatCard(st, pid, isEnded)).join("")}</div>` : ""}
          ${seats.left.length > 0 ? `<div class="mp-seat-left">${seats.left.map((pid) => renderPlayerSeatCard(st, pid, isEnded)).join("")}</div>` : ""}

          <div class="mp-board-cell">
            <div id="mp-board-wrap" class="mp-board-wrap">
              ${squaresHtml}

              <div class="mp-center">
                <div class="mp-center-top">
                  <div id="mp-bank-anchor" class="mp-bank-anchor">🏦 BANQUE</div>
                  <div id="mp-pot-anchor" class="mp-pot-box">
                    <span>💰</span>
                    <span style="font-size:0.68rem;font-weight:900;color:#e2e8f0;">CAGNOTTE</span>
                    <span class="mp-pot-val">${fmtEur(st.pot || 0)}</span>
                  </div>
                </div>

                ${transferHtml}

                <div class="mp-mini-dice-row">
                  ${miniDiceSVG(st.lastRoll?.d1 || 1)}
                  ${miniDiceSVG(st.lastRoll?.d2 || 1)}
                  ${st.lastRoll?.rollerName ? `
                    <div style="text-align:left;font-size:0.72rem;line-height:1.2;">
                      <div style="font-weight:900;color:#fff;">${ctx.esc(st.lastRoll.rollerName)}</div>
                      <div style="color:${st.lastRoll.isDouble ? "#facc15" : "#94a3b8"};font-weight:800;">
                        ${st.lastRoll.sum}${st.lastRoll.isDouble ? " ⚡ DOUBLE" : ""}
                      </div>
                    </div>
                  ` : ""}
                </div>

                ${st.lastCard ? `<div class="mp-card-drawn">${ctx.esc(st.lastCard.text)}</div>` : ""}

                ${centerActionHtml}

                <div class="mp-mini-log">
                  ${(st.logs || []).slice(0, 5).map((l) => `<div>${ctx.esc(l.text)}</div>`).join("")}
                </div>
              </div>
            </div>
          </div>

          ${seats.right.length > 0 ? `<div class="mp-seat-right">${seats.right.map((pid) => renderPlayerSeatCard(st, pid, isEnded)).join("")}</div>` : ""}
          ${seats.bottom.length > 0 ? `<div class="mp-seat-bottom">${seats.bottom.map((pid) => renderPlayerSeatCard(st, pid, isEnded)).join("")}</div>` : ""}
        </div>
      </div>
    `;

    // Attache (ou ré-attache sans coupure) la couche de dés 3D transparents sur le plateau
    const boardEl = root.querySelector("#mp-board-wrap");
    if (boardEl) dice3d.attach(boardEl);

    // Si un autre joueur (ou un Bot) vient de lancer les dés 3D, rejoue le même lancer en direct !
    clearTimeout(staleThrowTimer);
    if (st.activeThrow && st.activeThrow.id && !dice3d.hasSeen(st.activeThrow.id)) {
      const age = serverNow() - (st.activeThrow.ts || 0);
      if (age < 8000) {
        dice3d.playThrow(st.activeThrow, {
          title: `🎲 ${st.activeThrow.rollerName || "Joueur"} lance les dés...`
        });
      }
    }
    // Sécurité anti-blocage hôte si un joueur coupe son onglet en plein lancer 3D
    if (ctx.isHost() && st.activeThrow && st.turnStep === "roll") {
      staleThrowTimer = setTimeout(() => {
        if (latestState?.activeThrow?.id === st.activeThrow.id) {
          applyRollOutcome(latestState.activeThrow, true);
        }
      }, 6500);
    }

    // Lance la séquence visuelle : Sautillement case par case -> puis Billets volants -> puis suite Bot !
    if (newMoveToAnimate) {
      queuedTransfers = newTransferBatch;
      runPawnHopSequence(newMoveToAnimate, () => {
        if (queuedTransfers) {
          const b = queuedTransfers;
          queuedTransfers = null;
          playTransferBatch(b);
        }
        scheduleBotTurnIfNeeded(latestState);
      });
    } else if (newTransferBatch) {
      playTransferBatch(newTransferBatch);
      scheduleBotTurnIfNeeded(st);
    } else {
      scheduleBotTurnIfNeeded(st);
    }

    // Événements
    root.querySelector("#mp-fs-btn")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#mp-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
    root.querySelector("#mp-top-setup")?.addEventListener("click", () => {
      if (confirm("Retourner au lobby Monopoly ? La partie en cours sera réinitialisée.")) {
        ctx.updateData("", { phase: "setup" });
      }
    });
    root.querySelector("#mp-to-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    root.querySelector("#mp-replay")?.addEventListener("click", startGame);
    root.querySelector("#mp-close-worth")?.addEventListener("click", () => {
      if (!confirm("Clôturer la partie maintenant et sacrer le joueur avec le plus gros patrimoine ?")) return;
      const alive = aliveOrder(st).sort((a, b) => computeNetWorth(st, b) - computeNetWorth(st, a));
      ctx.updateData("", { phase: "ended", winnerId: alive[0] || null });
    });

    root.querySelector("#mp-act-roll")?.addEventListener("click", openInteractive3DRoll);
    root.querySelector("#mp-act-jailpay")?.addEventListener("click", () => actionPayJail(false, false));
    root.querySelector("#mp-act-jailcard")?.addEventListener("click", () => actionPayJail(true, false));
    root.querySelector("#mp-act-buy")?.addEventListener("click", () => actionBuyCurrent(true, false));
    root.querySelector("#mp-act-skipbuy")?.addEventListener("click", () => actionBuyCurrent(false, false));
    root.querySelector("#mp-act-paydebt")?.addEventListener("click", () => actionPayDebt(false));
    root.querySelector("#mp-act-bankrupt")?.addEventListener("click", () => {
      if (confirm("Déclarer faillite définitivement ?")) actionBankrupt(false);
    });
    root.querySelector("#mp-act-end")?.addEventListener("click", () => actionEndTurn(false));

    root.querySelector("#mp-act-manage")?.addEventListener("click", () => {
      inspectSqIdx = null; tradeOpen = false; manageOpen = true; renderDynModal();
    });
    root.querySelector("#mp-act-trade")?.addEventListener("click", () => {
      inspectSqIdx = null; manageOpen = false; tradeOpen = true;
      tradeDraft = { toId: "", giveProps: [], askProps: [], giveCash: 0, askCash: 0 };
      renderDynModal();
    });
    root.querySelector("#mp-tr-yes")?.addEventListener("click", () => respondTrade(true, false));
    root.querySelector("#mp-tr-no")?.addEventListener("click", () => respondTrade(false, false));

    root.querySelectorAll("[data-inspect]").forEach((el) => {
      el.addEventListener("click", () => {
        manageOpen = false; tradeOpen = false; inspectSqIdx = Number(el.dataset.inspect);
        renderDynModal();
      });
    });

    if (inspectSqIdx !== null || manageOpen || tradeOpen) renderDynModal();
  }

  const onFsChange = () => render();
  document.addEventListener("fullscreenchange", onFsChange);
  const unsubPlayers = ctx.onPlayersChange?.(() => render());

  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.phase || data.phase === "setup") {
      publishedMatchId = null;
      lastMoveAnimId = null;
      lastTransferBatchId = null;
    }
    render();
  });

  activeCleanup = () => {
    clearTimeout(botTimer);
    clearTimeout(staleThrowTimer);
    stopHopAnimation();
    dice3d.destroy();
    document.removeEventListener("fullscreenchange", onFsChange);
    if (document.fullscreenElement === shellEl) { try { document.exitFullscreen(); } catch {} }
    if (typeof unsubPlayers === "function") unsubPlayers();
  };

  render();
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
