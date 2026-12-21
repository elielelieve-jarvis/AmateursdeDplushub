// =========================================================
// MONOPOLY D+ V4 — TABLE EN CHÊNE DÉTAILLÉE, PARC D'ÉTÉ,
// JETON « À TON TOUR » VOLANT & SURBRILLANCE CONTRASTÉE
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
  brown:  { hex: "#8b4513", name: "Marron · Les Saint-Amans" },
  cyan:   { hex: "#5bc0eb", name: "Bleu Ciel · Sport" },
  pink:   { hex: "#d946a6", name: "Rose · Campagne" },
  orange: { hex: "#f97316", name: "Orange · Les QG" },
  red:    { hex: "#dc2626", name: "Rouge · Mazamet" },
  yellow: { hex: "#eab308", name: "Jaune · Escapades" },
  green:  { hex: "#16a34a", name: "Vert · Crêtes" },
  blue:   { hex: "#1d4ed8", name: "Bleu Foncé · Sommets" },
  rail:   { hex: "#475569", name: "Ravitos" },
  util:   { hex: "#7c3aed", name: "Tech Sport" }
};

// 40 cases classiques (rents = [nu, 1m, 2m, 3m, 4m, 1H, 2H, 3H])
const BOARD = [
  { i: 0,  type: "go",     name: "DÉPART",                 short: "DÉPART",       icon: "🏁" },
  { i: 1,  type: "prop",   name: "Saint-Amans-Valtoret",   short: "St-Amans V.",  group: "brown",  price: 60,  build: 50,  hotelBuild: 100, rents: [2, 10, 30, 90, 160, 250, 420, 650] },
  { i: 2,  type: "comm",   name: "Caisse de Communauté",   short: "Caisse",       icon: "📦" },
  { i: 3,  type: "prop",   name: "Saint-Amans-Soult",      short: "St-Amans S.",  group: "brown",  price: 60,  build: 50,  hotelBuild: 100, rents: [4, 20, 60, 180, 320, 450, 700, 1050] },
  { i: 4,  type: "tax",    name: "Taxe URSSAF",            short: "URSSAF",       icon: "💸", amount: 200 },
  { i: 5,  type: "rail",   name: "Ravito Soupe",           short: "Rav. Soupe",   icon: "🍲", group: "rail", price: 200 },
  { i: 6,  type: "prop",   name: "Le City (Stade)",        short: "Le City",      group: "cyan",   price: 100, build: 50,  hotelBuild: 100, rents: [6, 30, 90, 270, 400, 550, 850, 1250] },
  { i: 7,  type: "chance", name: "Chance",                 short: "Chance",       icon: "❓" },
  { i: 8,  type: "prop",   name: "Stade d'Aussillon",      short: "Aussillon",    group: "cyan",   price: 100, build: 50,  hotelBuild: 100, rents: [6, 30, 90, 270, 400, 550, 850, 1250] },
  { i: 9,  type: "prop",   name: "Basic-Fit",              short: "Basic-Fit",    group: "cyan",   price: 120, build: 50,  hotelBuild: 100, rents: [8, 40, 100, 300, 450, 600, 920, 1350] },

  { i: 10, type: "jail",   name: "PRISON / VISITE",        short: "PRISON",       icon: "⛓️" },
  { i: 11, type: "prop",   name: "La Frucharié",           short: "Frucharié",    group: "pink",   price: 140, build: 100, hotelBuild: 150, rents: [10, 50, 150, 450, 625, 750, 1150, 1650] },
  { i: 12, type: "util",   name: "Compagnie Garmin",       short: "Garmin",       icon: "⌚", group: "util", price: 150 },
  { i: 13, type: "prop",   name: "Aupillac",               short: "Aupillac",     group: "pink",   price: 140, build: 100, hotelBuild: 150, rents: [10, 50, 150, 450, 625, 750, 1150, 1650] },
  { i: 14, type: "prop",   name: "Bonne Combe",            short: "Bonne Combe",  group: "pink",   price: 160, build: 100, hotelBuild: 150, rents: [12, 60, 180, 500, 700, 900, 1350, 1900] },
  { i: 15, type: "rail",   name: "Ravito Bière",           short: "Rav. Bière",   icon: "🍺", group: "rail", price: 200 },
  { i: 16, type: "prop",   name: "Le V&B",                 short: "Le V&B",       group: "orange", price: 180, build: 100, hotelBuild: 150, rents: [14, 70, 200, 550, 750, 950, 1450, 2050] },
  { i: 17, type: "comm",   name: "Caisse de Communauté",   short: "Caisse",       icon: "📦" },
  { i: 18, type: "prop",   name: "Le Paris",               short: "Le Paris",     group: "orange", price: 180, build: 100, hotelBuild: 150, rents: [14, 70, 200, 550, 750, 950, 1450, 2050] },
  { i: 19, type: "prop",   name: "Le BBC",                 short: "Le BBC",       group: "orange", price: 200, build: 100, hotelBuild: 150, rents: [16, 80, 220, 600, 800, 1000, 1550, 2200] },

  { i: 20, type: "park",   name: "PARC GRATUIT",           short: "PARC",         icon: "🌳" },
  { i: 21, type: "prop",   name: "Village d'Hautpoul",     short: "Hautpoul",     group: "red",    price: 220, build: 150, hotelBuild: 200, rents: [18, 90, 250, 700, 875, 1050, 1650, 2350] },
  { i: 22, type: "chance", name: "Chance",                 short: "Chance",       icon: "❓" },
  { i: 23, type: "prop",   name: "La Passerelle",          short: "Passerelle",   group: "red",    price: 220, build: 150, hotelBuild: 200, rents: [18, 90, 250, 700, 875, 1050, 1650, 2350] },
  { i: 24, type: "prop",   name: "La Gachale",             short: "La Gachale",   group: "red",    price: 240, build: 150, hotelBuild: 200, rents: [20, 100, 300, 750, 925, 1100, 1750, 2500] },
  { i: 25, type: "rail",   name: "Ravito Gel",             short: "Rav. Gel",     icon: "⚡", group: "rail", price: 200 },
  { i: 26, type: "prop",   name: "Roquefort-sur-Soulzon",  short: "Roquefort",    group: "yellow", price: 260, build: 150, hotelBuild: 200, rents: [22, 110, 330, 800, 975, 1150, 1850, 2650] },
  { i: 27, type: "prop",   name: "Rue de Mazamet",         short: "Mazamet",      group: "yellow", price: 260, build: 150, hotelBuild: 200, rents: [22, 110, 330, 800, 975, 1150, 1850, 2650] },
  { i: 28, type: "util",   name: "Serveur Strava",         short: "Strava",       icon: "📱", group: "util", price: 150 },
  { i: 29, type: "prop",   name: "Capitole Toulouse",      short: "Capitole",     group: "yellow", price: 280, build: 150, hotelBuild: 200, rents: [24, 120, 360, 850, 1025, 1200, 1950, 2800] },

  { i: 30, type: "gojail", name: "ALLEZ EN PRISON",        short: "PRISON !",     icon: "🚔" },
  { i: 31, type: "prop",   name: "Croix de Prat",          short: "Croix Prat",   group: "green",  price: 300, build: 200, hotelBuild: 300, rents: [26, 130, 390, 900, 1100, 1275, 2050, 3000] },
  { i: 32, type: "prop",   name: "Roc de Peyremaux",       short: "Peyremaux",    group: "green",  price: 300, build: 200, hotelBuild: 300, rents: [26, 130, 390, 900, 1100, 1275, 2050, 3000] },
  { i: 33, type: "comm",   name: "Caisse de Communauté",   short: "Caisse",       icon: "📦" },
  { i: 34, type: "prop",   name: "Montagne Noire",         short: "Mont. Noire",  group: "green",  price: 320, build: 200, hotelBuild: 300, rents: [28, 150, 450, 1000, 1200, 1400, 2250, 3300] },
  { i: 35, type: "rail",   name: "Ravito Raclette",        short: "Rav. Racl.",   icon: "🧀", group: "rail", price: 200 },
  { i: 36, type: "chance", name: "Chance",                 short: "Chance",       icon: "❓" },
  { i: 37, type: "prop",   name: "Mont Valier",            short: "Mont Valier",  group: "blue",   price: 350, build: 200, hotelBuild: 300, rents: [35, 175, 500, 1100, 1300, 1500, 2500, 3800] },
  { i: 38, type: "tax",    name: "Taxe Plaques Carbone",   short: "Carbone",      icon: "💎", amount: 150 },
  { i: 39, type: "prop",   name: "Sommet Pic de Nore",     short: "Pic de Nore",  group: "blue",   price: 400, build: 200, hotelBuild: 300, rents: [50, 200, 600, 1400, 1700, 2000, 3400, 5000] }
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
  { text: "Contrôle antidopage positif au Roquefort : file direct en Prison sans passer par Départ !", kind: "jail" },
  { text: "Tu recules de 3 cases parce que tu as oublié tes bâtons au ravito.", kind: "move_rel", delta: -3 },
  { text: "Sprint vers le Ravito le plus proche !", kind: "nearest_rail" },
  { text: "Tu trouves une Carte « Sortie de Prison Gratuite » dans ta poche ! (Conservée en main)", kind: "jail_card" },
  { text: "Excès de vitesse en Twingo entre Saint-Amans et Mazamet : 100 € dans la cagnotte !", kind: "pay_pot", amount: 100 },
  { text: "Direction Le V&B pour l'apéro ! Si tu passes par Départ, +200 €.", kind: "move_to", pos: 16 },
  { text: "Tournée générale au BBC : paie 50 € à chaque joueur !", kind: "pay_all", amount: 50 },
  { text: "Tu bats le KOM Strava sur La Passerelle : la banque te sponsorise +150 € !", kind: "gain", amount: 150 },
  { text: "Impôt foncier sur tes chalets : 35 € par maison et 110 € par hôtel dans la cagnotte !", kind: "repairs", house: 35, hotel: 110 },
  { text: "Escapade au Capitole Toulouse ! Si tu passes par Départ, +200 €.", kind: "move_to", pos: 29 }
];

const COMM_CARDS = [
  { text: "Tu vends tes vieilles chaussures de trail trouées sur Vinted à un collectionneur louche : +150 € !", kind: "gain", amount: 150 },
  { text: "Erreur bancaire en ta faveur (chut) : +200 € !", kind: "gain", amount: 200 },
  { text: "Abonnement Basic-Fit oublié depuis 6 mois : 120 € dans la cagnotte.", kind: "pay_pot", amount: 120 },
  { text: "Tournée de bières au Paris : chaque joueur te paie 50 € !", kind: "collect_all", amount: 50 },
  { text: "Tu as oublié d'arrêter ta Garmin en rentrant d'Aupillac : amende Strava de 100 €.", kind: "pay_pot", amount: 100 },
  { text: "Tu obtiens une Carte « Sortie de Prison Gratuite » ! (Conservée en main)", kind: "jail_card" },
  { text: "Petit pont encaissé au City devant tout le quartier : 75 € de honte dans la cagnotte.", kind: "pay_pot", amount: 75 },
  { text: "Prime de record personnel au Stade d'Aussillon : +100 € !", kind: "gain", amount: 100 },
  { text: "Ravalement de façade : paie 25 € par maison et 90 € par hôtel dans la cagnotte !", kind: "repairs", house: 25, hotel: 90 },
  { text: "Arrestation pour blague trop limite en vocal : direction la Prison !", kind: "jail" },
  { text: "Tu retrouves un billet de 100 € dans un vieux short de course : +100 € !", kind: "gain", amount: 100 },
  { text: "Pari sportif improbable passé à la 94ᵉ minute : +180 € !", kind: "gain", amount: 180 }
];

const BOT_PROFILES = [
  { name: "Bot_Picsou",  color: "#d97706", token: "etron" },
  { name: "Bot_Kilian",  color: "#0284c7", token: "trail" },
  { name: "Bot_Bernard", color: "#db2777", token: "trone" }
];

const DICE_PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]]
};

// =========================================================
// TEXTURES PROCÉDURALES HD (BOIS DE CHÊNE & PELOUSE D'ÉTÉ)
// =========================================================
let cachedTextures = null;

function getParkTextures() {
  if (cachedTextures) return cachedTextures;

  // 1. Planches de chêne massif détaillées (veines, nœuds, rainures 3D, clous)
  const wc = document.createElement("canvas");
  wc.width = 512;
  wc.height = 512;
  const g = wc.getContext("2d");

  const plankCount = 5;
  const plankH = wc.height / plankCount;
  const plankTones = [
    ["#b87c45", "#a36835", "#c48b53"],
    ["#a96e3a", "#955b2b", "#b67c46"],
    ["#c0864f", "#aa703a", "#ca935c"],
    ["#a56b36", "#8f5727", "#b47942"],
    ["#b57943", "#9d6330", "#c28850"]
  ];

  // PRNG déterministe pour un bois toujours cohérent et joli
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const [cMid, cDark, cLight] = plankTones[p % plankTones.length];

    // Base dégradée de la planche
    const bg = g.createLinearGradient(0, y0, 0, y0 + plankH);
    bg.addColorStop(0, cLight);
    bg.addColorStop(0.12, cMid);
    bg.addColorStop(0.84, cDark);
    bg.addColorStop(1, "#6b3e1b");
    g.fillStyle = bg;
    g.fillRect(0, y0, wc.width, plankH);

    // Fibres longitudinales ondulées (veinage chêne)
    const knotX = 80 + rand() * 360;
    const knotY = y0 + 24 + rand() * (plankH - 48);
    const knotR = 9 + rand() * 8;

    for (let i = 0; i < 48; i++) {
      const baseY = y0 + 3 + (i / 48) * (plankH - 6);
      const amp = 1.4 + rand() * 2.4;
      const freq = 0.012 + rand() * 0.016;
      const phase = rand() * Math.PI * 2;
      g.strokeStyle = i % 3 === 0
        ? `rgba(68, 36, 14, ${0.12 + rand() * 0.14})`
        : `rgba(255, 226, 178, ${0.06 + rand() * 0.09})`;
      g.lineWidth = 0.7 + rand() * 1.3;
      g.beginPath();
      for (let x = 0; x <= wc.width; x += 12) {
        let yy = baseY + Math.sin(x * freq + phase) * amp;
        const dx = x - knotX;
        const dy = yy - knotY;
        const dist = Math.hypot(dx, dy);
        if (dist < knotR * 3.4) {
          const push = Math.exp(-(dist * dist) / (knotR * knotR * 4.2)) * knotR * 0.85;
          yy += (dy >= 0 ? 1 : -1) * push;
        }
        yy = Math.max(y0 + 2, Math.min(y0 + plankH - 3, yy));
        if (x === 0) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    }

    // Nœud de bois organique
    const kGrad = g.createRadialGradient(knotX, knotY, 1, knotX, knotY, knotR * 1.4);
    kGrad.addColorStop(0, "rgba(48, 24, 9, 0.78)");
    kGrad.addColorStop(0.55, "rgba(78, 42, 16, 0.45)");
    kGrad.addColorStop(1, "rgba(78, 42, 16, 0)");
    g.fillStyle = kGrad;
    g.beginPath();
    g.ellipse(knotX, knotY, knotR * 1.55, knotR * 0.72, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
    g.fill();

    // Pores & micro-grain du bois
    for (let s = 0; s < 140; s++) {
      g.fillStyle = s % 2 === 0 ? "rgba(52, 27, 10, 0.16)" : "rgba(255, 236, 200, 0.09)";
      g.fillRect(rand() * wc.width, y0 + 3 + rand() * (plankH - 6), 5 + rand() * 12, 1);
    }

    // Jointure verticale discrète de planche + 2 chevilles/têtes de clous
    const jointX = Math.floor(((p * 173 + 110) % 410) + 50);
    g.fillStyle = "rgba(44, 22, 8, 0.52)";
    g.fillRect(jointX, y0, 2, plankH);
    g.fillStyle = "rgba(255, 232, 195, 0.16)";
    g.fillRect(jointX + 2, y0, 1.5, plankH);

    [y0 + 18, y0 + plankH - 18].forEach((ny) => {
      [jointX - 11, jointX + 12].forEach((nx) => {
        g.fillStyle = "rgba(40, 20, 8, 0.65)";
        g.beginPath(); g.arc(nx, ny, 3.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = "rgba(180, 130, 85, 0.55)";
        g.beginPath(); g.arc(nx - 0.8, ny - 0.8, 1.4, 0, Math.PI * 2); g.fill();
      });
    });

    // Rainure profonde entre 2 planches + chanfrein lumineux
    g.fillStyle = "rgba(38, 18, 6, 0.78)";
    g.fillRect(0, y0 + plankH - 3, wc.width, 3);
    g.fillStyle = "rgba(255, 235, 198, 0.28)";
    g.fillRect(0, y0, wc.width, 2);
  }

  // 2. Pelouse de parc d'été texturée (brins d'herbe + quelques pâquerettes)
  const gc = document.createElement("canvas");
  gc.width = 256;
  gc.height = 256;
  const gg = gc.getContext("2d");

  gg.fillStyle = "#2d6a36";
  gg.fillRect(0, 0, 256, 256);

  // Taches de lumière douce dans l'herbe
  for (let i = 0; i < 18; i++) {
    const x = rand() * 256, y = rand() * 256, r = 18 + rand() * 34;
    const lg = gg.createRadialGradient(x, y, 2, x, y, r);
    lg.addColorStop(0, i % 2 === 0 ? "rgba(134, 239, 172, 0.14)" : "rgba(20, 62, 28, 0.18)");
    lg.addColorStop(1, "rgba(0,0,0,0)");
    gg.fillStyle = lg;
    gg.fillRect(0, 0, 256, 256);
  }

  // Brins d'herbe
  const grassCols = ["#3b8241", "#4b994c", "#24572c", "#62ad55", "#7ec462"];
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const h = 5 + rand() * 9;
    const lean = (rand() - 0.5) * 5;
    gg.strokeStyle = grassCols[Math.floor(rand() * grassCols.length)];
    gg.lineWidth = 1 + rand() * 0.9;
    gg.beginPath();
    gg.moveTo(x, y);
    gg.quadraticCurveTo(x + lean * 0.5, y - h * 0.6, x + lean, y - h);
    gg.stroke();
  }

  // Petites pâquerettes d'été
  for (let f = 0; f < 5; f++) {
    const fx = 16 + rand() * 224, fy = 16 + rand() * 224;
    gg.fillStyle = "rgba(255, 255, 245, 0.85)";
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      gg.beginPath(); gg.arc(fx + Math.cos(a) * 2.5, fy + Math.sin(a) * 2.5, 1.7, 0, Math.PI * 2); gg.fill();
    }
    gg.fillStyle = "#facc15";
    gg.beginPath(); gg.arc(fx, fy, 1.5, 0, Math.PI * 2); gg.fill();
  }

  cachedTextures = {
    wood: wc.toDataURL("image/png"),
    grass: gc.toDataURL("image/png")
  };
  return cachedTextures;
}

// =========================================================
// COULEUR DE SURBRILLANCE GARANTIE DIFFÉRENTE DE CELLE DU JOUEUR
// =========================================================
function hexToHue(hex) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return 210;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  if (d < 0.05) return -1; // gris/blanc/noir
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return h;
}

function getContrastHighlight(playerHex) {
  const h = hexToHue(playerHex);
  // Joueur jaune / orange / marron -> Surbrillance Émeraude-Turquoise éclatante
  if (h >= 22 && h <= 85) {
    return {
      border: "#059669",
      glow: "rgba(16, 185, 129, 0.62)",
      bg: "linear-gradient(155deg, #ecfdf5 0%, #a7f3d0 100%)",
      badgeBg: "linear-gradient(135deg, #059669, #0d9488)",
      badgeText: "#ffffff"
    };
  }
  // Joueur rouge / rose / magenta -> Surbrillance Cyan-Lagon lumineuse
  if (h >= 305 || (h >= 0 && h < 22)) {
    return {
      border: "#0284c7",
      glow: "rgba(14, 165, 233, 0.62)",
      bg: "linear-gradient(155deg, #f0f9ff 0%, #bae6fd 100%)",
      badgeBg: "linear-gradient(135deg, #0284c7, #2563eb)",
      badgeText: "#ffffff"
    };
  }
  // Joueur vert / cyan / bleu / violet / neutre -> Surbrillance Or Solaire éclatante
  return {
    border: "#d97706",
    glow: "rgba(245, 158, 11, 0.68)",
    bg: "linear-gradient(155deg, #fffbeb 0%, #fde68a 100%)",
    badgeBg: "linear-gradient(135deg, #f59e0b, #ea580c)",
    badgeText: "#ffffff"
  };
}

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
      <rect x="6" y="6" width="88" height="88" rx="18" fill="#fffdf7" stroke="#9ca3af" stroke-width="5"/>
      ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10.5" fill="${val === 6 ? "#dc2626" : "#111827"}"/>`).join("")}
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
    turnPass: () => {
      beep(360, 520, 0.14, "sine", 0.1, 0);
      beep(660, 880, 0.14, "triangle", 0.13, 0.42);
    },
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
  const textures = getParkTextures();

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
  let lastRenderedTurnPid = null;
  let visualPosOverrides = {};
  let hopAnimRunning = false;
  let hopTimer = null;
  let queuedTransfers = null;
  let botTimer = null;
  let staleThrowTimer = null;

  function avatarHTML(p, size = 26) {
    if (!p) return "";
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#15803d";
    if (!src) {
      return `<span style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${col};background:${col};display:inline-flex;align-items:center;justify-content:center;font-size:0.62rem;font-weight:900;color:#fff;flex-shrink:0;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${col};object-fit:cover;background:#1e293b;flex-shrink:0;" />`;
  }

  container.innerHTML = `
    <style>
      /* =========================================================
         THÈME PARC FORESTIER D'ÉTÉ + TABLE EN CHÊNE MASSIF DÉTAILLÉE
         ========================================================= */
      .mp-shell {
        position: relative; width: 100%; display: flex; flex-direction: column; gap: 10px;
        border-radius: 20px; overflow: hidden;
        padding: 18px;
        background-image:
          radial-gradient(ellipse at 16% 8%, rgba(254, 249, 195, 0.42) 0%, transparent 44%),
          radial-gradient(ellipse at 86% 14%, rgba(217, 249, 157, 0.28) 0%, transparent 42%),
          linear-gradient(125deg, rgba(254, 243, 199, 0.16) 0%, transparent 32%, rgba(254, 243, 199, 0.12) 48%, transparent 66%),
          radial-gradient(circle at 50% 50%, transparent 52%, rgba(11, 39, 18, 0.52) 100%),
          var(--grass-tex);
        background-size: auto, auto, auto, auto, 256px 256px;
        border: 3px solid #593315;
        box-shadow: inset 0 0 65px rgba(10, 38, 16, 0.55), 0 16px 42px rgba(0, 0, 0, 0.48);
        color: #1f2937;
      }

      /* Branches & feuillage d'été décoratifs dans les 4 coins du parc */
      .mp-foliage {
        position: absolute; pointer-events: none; z-index: 0; opacity: 0.92;
        filter: drop-shadow(0 8px 12px rgba(7, 30, 12, 0.45));
      }
      .mp-foliage.tl { top: -8px; left: -8px; width: 175px; height: 150px; }
      .mp-foliage.tr { top: -8px; right: -8px; width: 175px; height: 150px; transform: scaleX(-1); }
      .mp-foliage.bl { bottom: -10px; left: -10px; width: 165px; height: 140px; transform: scaleY(-1); }
      .mp-foliage.br { bottom: -10px; right: -10px; width: 165px; height: 140px; transform: scale(-1, -1); }

      .mp-shell:fullscreen {
        border-radius: 0; border: 0; padding: 14px 18px; height: 100vh; overflow-y: auto;
      }
      .mp-shell:fullscreen .mp-board-wrap { max-width: min(70vh, 62vw); }
      .mp-shell:fullscreen .mp-table-grid.no-sides .mp-board-wrap { max-width: min(72vh, 88vw); }

      #mp-root { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 10px; width: 100%; }
      .mp-row { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
      .mp-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

      /* === TABLE DE PIQUE-NIQUE EN CHÊNE MASSIF (TEXTURE HD + RAYONS DE SOLEIL) === */
      .mp-wood-table {
        position: relative;
        display: flex; flex-direction: column; gap: 12px;
        padding: 16px 18px 20px; border-radius: 18px;
        background-image:
          /* Rayons de soleil filtrés par les feuilles sur le bois */
          radial-gradient(ellipse at 18% 12%, rgba(255, 248, 214, 0.28) 0%, transparent 40%),
          radial-gradient(ellipse at 82% 22%, rgba(255, 244, 198, 0.22) 0%, transparent 36%),
          radial-gradient(ellipse at 74% 88%, rgba(42, 20, 6, 0.34) 0%, transparent 45%),
          linear-gradient(180deg, rgba(255, 244, 214, 0.12) 0%, rgba(0, 0, 0, 0) 14%, rgba(0, 0, 0, 0) 86%, rgba(40, 18, 5, 0.32) 100%),
          var(--wood-tex);
        background-size: auto, auto, auto, auto, 512px 512px;
        border: 6px solid #5c3314;
        outline: 2px solid #d4a36a;
        outline-offset: -5px;
        box-shadow:
          inset 0 2px 3px rgba(255, 244, 214, 0.45),
          inset 0 -8px 18px rgba(45, 20, 6, 0.55),
          0 18px 44px rgba(8, 28, 13, 0.65),
          0 6px 0 #3f210b;
      }

      /* BARRE DU HAUT EN BOIS GRAVÉ */
      .mp-wood-header {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
        padding: 8px 14px; border-radius: 11px;
        background: linear-gradient(180deg, rgba(64, 35, 14, 0.94), rgba(42, 22, 8, 0.96));
        border: 1.5px solid #d4a36a;
        color: #fef3c7;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 236, 198, 0.25);
      }

      /* BOUTONS THÈME BOIS & PARCHEMIN */
      .mp-btn {
        padding: 6px 12px; border-radius: 9px; font-size: 0.78rem; font-weight: 800; cursor: pointer;
        background: #fef9ee; border: 1.5px solid #9c6f44; color: #3d2410;
        box-shadow: 0 2px 0 rgba(68, 39, 18, 0.32); transition: 0.12s;
      }
      .mp-btn:hover:not(:disabled) { background: #fffdf8; border-color: #6b3f1d; transform: translateY(-1px); }
      .mp-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .mp-btn.primary {
        background: linear-gradient(180deg, #dc2626, #b91c1c);
        border-color: #7f1d1d; color: #ffffff;
        box-shadow: 0 3px 0 #7f1d1d, 0 5px 12px rgba(127, 29, 29, 0.35);
      }
      .mp-btn.primary:hover:not(:disabled) { background: linear-gradient(180deg, #ef4444, #dc2626); }
      .mp-btn.green {
        background: linear-gradient(180deg, #16a34a, #15803d);
        border-color: #14532d; color: #ffffff;
        box-shadow: 0 3px 0 #14532d;
      }
      .mp-btn.danger { background: #fee2e2; border-color: #dc2626; color: #991b1b; }
      .mp-btn.dark-wood {
        background: rgba(254, 243, 199, 0.14); border-color: rgba(254, 243, 199, 0.45); color: #fef3c7;
        box-shadow: none;
      }
      .mp-btn.dark-wood:hover:not(:disabled) { background: rgba(254, 243, 199, 0.25); color: #ffffff; }

      .mp-info-btn {
        width: 31px; height: 31px; border-radius: 50%; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 0.95rem; font-family: Georgia, serif;
        background: #fef3c7; border: 2px solid #b45309; color: #78350f;
        cursor: pointer; transition: 0.13s;
      }
      .mp-info-btn:hover { background: #fde68a; transform: scale(1.07); }

      /* LOBBY PIONS SUR PARCHEMIN */
      .mp-parchment {
        background: #fbf6e9; border: 2px solid #8c5d33; border-radius: 13px;
        padding: 13px; display: flex; flex-direction: column; gap: 11px;
        color: #1f2937; box-shadow: 0 6px 18px rgba(45, 25, 10, 0.3);
      }
      .mp-token-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(122px, 1fr)); gap: 8px; }
      .mp-token-btn {
        padding: 10px 8px; border-radius: 11px; text-align: center; cursor: pointer;
        background: #ffffff; border: 2px solid #d6c3a5; color: #1f2937;
        display: flex; flex-direction: column; align-items: center; gap: 3px; transition: 0.13s;
        box-shadow: 0 2px 5px rgba(0,0,0,0.08);
      }
      .mp-token-btn:hover:not(:disabled) { border-color: #15803d; transform: translateY(-2px); }
      .mp-token-btn.mine { border-color: #16a34a; background: #dcfce7; box-shadow: 0 0 0 2px rgba(22, 163, 74, 0.3); }
      .mp-token-btn.taken { opacity: 0.45; cursor: not-allowed; background: #f3f4f6; }
      .mp-token-icon { font-size: 1.85rem; line-height: 1; }

      .mp-chip {
        padding: 5px 10px; border-radius: 8px; font-size: 0.77rem; font-weight: 800;
        background: #f5ecda; border: 1.5px solid #c9ae85; color: #4a2e16; cursor: pointer;
      }
      .mp-chip.active { border-color: #15803d; background: #16a34a; color: #ffffff; }

      /* BANDEAU ORDRE DE PASSAGE DU TOUR */
      .mp-order-bar {
        display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px;
        padding: 6px 11px; border-radius: 11px;
        background: rgba(251, 246, 233, 0.94); border: 1.5px solid #8c5d33;
        box-shadow: 0 4px 12px rgba(45, 25, 10, 0.28);
      }
      .mp-order-pill {
        display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 99px;
        background: #ffffff; border: 1.5px solid #d1bfa3;
        font-size: 0.76rem; font-weight: 800; color: #374151; transition: 0.16s;
      }
      .mp-order-pill.cur {
        border-color: var(--hl-b, #d97706); background: var(--hl-bg, #fef3c7); color: #111827;
        box-shadow: 0 0 0 2px var(--hl-g, rgba(245, 158, 11, 0.5)), 0 3px 10px rgba(0, 0, 0, 0.22);
        transform: scale(1.07);
      }
      .mp-order-pill.dead { opacity: 0.4; text-decoration: line-through; }
      .mp-order-arrow { color: #8b5a2b; font-size: 0.78rem; font-weight: 900; }

      /* === TABLE DE JEU : JOUEURS TOUT AUTOUR DU PLATEAU === */
      .mp-table-grid {
        display: grid;
        grid-template-columns: minmax(195px, 242px) minmax(420px, 660px) minmax(195px, 242px);
        grid-template-rows: auto auto auto;
        gap: 13px;
        justify-content: center;
        align-items: center;
        padding-top: 8px;
      }
      .mp-table-grid.no-sides { grid-template-columns: minmax(0, 680px); }
      .mp-seat-top {
        grid-row: 1; grid-column: 1 / -1;
        display: flex; justify-content: center; align-items: stretch; gap: 12px; flex-wrap: wrap;
      }
      .mp-seat-left {
        grid-row: 2; grid-column: 1;
        display: flex; flex-direction: column; justify-content: center; gap: 14px;
      }
      .mp-board-cell {
        grid-row: 2; grid-column: 2;
        display: flex; justify-content: center; align-items: center; width: 100%;
      }
      .mp-table-grid.no-sides .mp-board-cell { grid-column: 1; }
      .mp-seat-right {
        grid-row: 2; grid-column: 3;
        display: flex; flex-direction: column; justify-content: center; gap: 14px;
      }
      .mp-seat-bottom {
        grid-row: 3; grid-column: 1 / -1;
        display: flex; justify-content: center; align-items: stretch; gap: 12px; flex-wrap: wrap;
      }
      .mp-seat-top .mp-pcard, .mp-seat-bottom .mp-pcard {
        flex: 0 1 325px; max-width: 355px; width: 100%;
      }

      @media (max-width: 980px) {
        .mp-table-grid { grid-template-columns: 1fr !important; }
        .mp-seat-top, .mp-seat-left, .mp-seat-right, .mp-seat-bottom, .mp-board-cell {
          grid-column: 1 !important; grid-row: auto !important;
        }
        .mp-seat-left, .mp-seat-right { flex-direction: row; flex-wrap: wrap; }
        .mp-seat-left .mp-pcard, .mp-seat-right .mp-pcard { flex: 1 1 220px; }
      }

      /* =========================================================
         PLATEAU MONOPOLY CLASSIQUE VERT MENTHE & CRÈME
         ========================================================= */
      .mp-board-wrap {
        position: relative;
        width: 100%; max-width: 660px; aspect-ratio: 1 / 1;
        display: grid;
        grid-template-columns: 1.38fr repeat(9, 1fr) 1.38fr;
        grid-template-rows: 1.38fr repeat(9, 1fr) 1.38fr;
        background: #1f2937;
        border: 7px solid #1b4332;
        outline: 2px solid #e5c28d;
        border-radius: 10px;
        overflow: hidden;
        box-shadow:
          0 20px 44px rgba(24, 12, 4, 0.62),
          0 6px 14px rgba(0, 0, 0, 0.36);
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

      .mp-sq {
        position: relative;
        background: #e9f3e7;
        border: 1px solid #2c3e35;
        display: flex; flex-direction: column; justify-content: space-between; align-items: center;
        padding: 0 1px 2px; overflow: hidden; cursor: pointer; text-align: center;
        transition: background 0.12s, box-shadow 0.15s;
      }
      .mp-sq:hover { background: #fffdf2; z-index: 3; }
      .mp-sq.corner {
        background: linear-gradient(135deg, #f4f9ef 0%, #dbead7 100%);
        justify-content: center; gap: 2px; padding: 3px;
      }
      .mp-sq.sq-go { background: linear-gradient(135deg, #fef2f2 0%, #fde68a 100%); }
      .mp-sq.sq-jail { background: linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%); }
      .mp-sq.sq-park { background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%); }
      .mp-sq.sq-gojail { background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%); }

      .mp-sq.mortgaged { filter: grayscale(0.8); opacity: 0.72; background: #d6d3d1; }
      .mp-sq.active-pos {
        box-shadow: inset 0 0 0 3px var(--active-hl, #d97706), inset 0 0 14px rgba(245, 158, 11, 0.35);
        z-index: 4;
      }

      .mp-band {
        width: 100%; height: 24%; min-height: 10px;
        display: flex; align-items: center; justify-content: center; gap: 1px;
        font-size: clamp(0.42rem, 0.85vw, 0.68rem); line-height: 1;
        border-bottom: 1.5px solid #1f2937;
      }
      .mp-sq-name {
        font-size: clamp(0.41rem, 0.72vw, 0.62rem); font-weight: 900; color: #111827;
        line-height: 1.05; padding: 0 2px; word-break: break-word;
        font-family: 'Trebuchet MS', 'Segoe UI', sans-serif;
      }
      .mp-sq-price { font-size: clamp(0.4rem, 0.68vw, 0.58rem); font-weight: 800; color: #374151; }
      .mp-owner-dot {
        position: absolute; bottom: 2px; right: 2px;
        width: 9px; height: 9px; border-radius: 50%; border: 1.5px solid #ffffff;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.55);
      }
      .mp-sq-tokens {
        position: absolute; inset: 0; pointer-events: none;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1px;
        padding: 3px;
      }
      .mp-board-tok {
        font-size: clamp(0.86rem, 1.65vw, 1.34rem); line-height: 1;
        filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.55));
        background: rgba(255, 253, 245, 0.92); border-radius: 50%; padding: 2px;
        border: 2px solid var(--ptc, #111827);
        transition: transform 0.14s ease;
      }
      .mp-board-tok.cur {
        border-color: var(--hl-b, #d97706);
        background: var(--hl-bg, radial-gradient(circle, #fef08a, #ffffff));
        box-shadow: 0 0 0 2.5px var(--hl-b, #d97706), 0 0 16px var(--hl-g, rgba(217, 119, 6, 0.85));
        animation: mpCurToken 0.72s ease-in-out infinite alternate;
        z-index: 6;
      }
      .mp-board-tok.hopping { animation: mpHop 0.18s cubic-bezier(0.22, 1, 0.36, 1) !important; }
      @keyframes mpCurToken {
        from { transform: translateY(0) scale(1.12); }
        to   { transform: translateY(-4px) scale(1.25); }
      }
      @keyframes mpHop {
        0%   { transform: translateY(0) scale(1.1); }
        45%  { transform: translateY(-14px) scale(1.38); }
        100% { transform: translateY(0) scale(1.15); }
      }

      /* CENTRE DU PLATEAU CLASSIQUE */
      .mp-center {
        grid-row: 2 / 11; grid-column: 2 / 11;
        background: radial-gradient(circle at 50% 45%, #d9eedb 0%, #c6e3c8 72%, #b7d9b9 100%);
        padding: clamp(7px, 1.25vw, 14px);
        display: flex; flex-direction: column; justify-content: space-between; align-items: center;
        gap: 6px; overflow-y: auto; position: relative;
      }
      .mp-vintage-logo {
        display: inline-block; padding: 3px 14px; border-radius: 6px;
        background: #dc2626; border: 2px solid #ffffff;
        box-shadow: 0 0 0 2px #991b1b, 0 4px 10px rgba(0, 0, 0, 0.22);
        color: #ffffff; font-weight: 900; font-size: clamp(0.76rem, 1.45vw, 1.05rem);
        letter-spacing: 2px; text-transform: uppercase; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
      }

      .mp-center-top {
        display: flex; align-items: center; justify-content: center; gap: 7px; flex-wrap: wrap; width: 100%;
      }
      .mp-bank-anchor {
        display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 99px;
        background: #ffffff; border: 1.5px solid #1e3a8a;
        font-size: 0.72rem; font-weight: 900; color: #1e3a8a;
        box-shadow: 0 2px 5px rgba(0,0,0,0.12);
      }
      .mp-pot-box {
        display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 99px;
        background: linear-gradient(135deg, #fef3c7, #fde68a); border: 2px solid #b45309;
        box-shadow: 0 2px 8px rgba(180, 83, 9, 0.24);
      }
      .mp-pot-val { font-size: clamp(0.88rem, 1.75vw, 1.18rem); font-weight: 900; color: #92400e; font-family: ui-monospace, monospace; }

      .mp-transfer-box {
        width: 100%; padding: 6px 10px; border-radius: 10px; text-align: center;
        background: rgba(255, 253, 245, 0.92); border: 1.5px solid #84a98c; color: #1f2937;
        box-shadow: 0 2px 6px rgba(0,0,0,0.08);
      }
      .mp-transfer-box.heavy { border-color: #d97706; background: #fffbeb; }
      .mp-transfer-box.heist {
        border: 2px solid #dc2626;
        background: linear-gradient(135deg, #fee2e2, #ffedd5);
        box-shadow: 0 0 18px rgba(220, 38, 38, 0.45);
        animation: mpPop 0.36s ease-out;
      }
      .mp-transfer-box.jackpot {
        border: 2px solid #16a34a;
        background: linear-gradient(135deg, #dcfce7, #fef3c7);
        box-shadow: 0 0 18px rgba(22, 163, 74, 0.42);
      }
      @keyframes mpPop { from { transform: scale(1.08); } to { transform: scale(1); } }
      .mp-transfer-flow {
        display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap;
        font-weight: 900; font-size: clamp(0.75rem, 1.2vw, 0.9rem);
      }
      .mp-transfer-amt {
        font-family: ui-monospace, monospace; font-size: clamp(0.86rem, 1.55vw, 1.12rem);
        padding: 1px 8px; border-radius: 7px; background: #14532d; color: #fef08a;
      }

      .mp-mini-dice-row { display: flex; align-items: center; justify-content: center; gap: 8px; }
      .mp-mini-die {
        width: clamp(32px, 4.3vw, 44px); height: clamp(32px, 4.3vw, 44px);
        filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.25));
      }

      .mp-turn-banner {
        width: 100%; padding: 9px 11px; border-radius: 11px; text-align: center;
        background: rgba(255, 253, 246, 0.96); border: 2px solid var(--tc, #15803d);
        box-shadow: 0 4px 12px rgba(20, 50, 28, 0.16);
        display: flex; flex-direction: column; gap: 7px; align-items: center;
      }

      .mp-card-drawn {
        width: 100%; padding: 7px 10px; border-radius: 9px; font-size: 0.75rem; font-weight: 800;
        background: #fef3c7; border: 2px dashed #d97706; color: #78350f;
        text-align: center; box-shadow: 0 2px 6px rgba(0,0,0,0.1);
      }

      .mp-mini-log {
        width: 100%; max-height: 58px; overflow-y: auto;
        font-size: 0.67rem; color: #374151; text-align: left;
        background: rgba(255, 255, 255, 0.65); border: 1px solid rgba(44, 62, 53, 0.22);
        border-radius: 8px; padding: 5px 7px;
        display: flex; flex-direction: column; gap: 2px;
      }

      /* =========================================================
         CARTES JOUEURS + SURBRILLANCE TOTALE CONTRASTÉE + JETON DE TOUR
         ========================================================= */
      .mp-pcard {
        position: relative;
        background: #fdf9ef; border: 2px solid #8c5d33;
        border-top: 5px solid var(--pc); border-radius: 13px; padding: 10px 10px 9px;
        display: flex; flex-direction: column; gap: 6px;
        transition: transform 0.22s ease, box-shadow 0.22s ease, opacity 0.22s ease, border-color 0.22s ease;
        color: #1f2937;
        box-shadow: 0 6px 16px rgba(34, 17, 5, 0.36);
        opacity: 0.86;
      }
      .mp-pcard.cur {
        opacity: 1;
        background: var(--hl-bg);
        border: 3px solid var(--hl-b);
        border-top: 6px solid var(--pc);
        transform: translateY(-3px) scale(1.03);
        box-shadow:
          0 0 0 4px var(--hl-g),
          0 0 32px var(--hl-g),
          0 14px 28px rgba(24, 12, 4, 0.5);
        animation: mpActiveCardPulse 1.4s ease-in-out infinite alternate;
        z-index: 8;
      }
      @keyframes mpActiveCardPulse {
        from { box-shadow: 0 0 0 3px var(--hl-g), 0 0 22px var(--hl-g), 0 12px 24px rgba(24,12,4,0.45); }
        to   { box-shadow: 0 0 0 6px var(--hl-g), 0 0 38px var(--hl-g), 0 16px 32px rgba(24,12,4,0.55); }
      }
      .mp-pcard.bankrupt { opacity: 0.42; filter: grayscale(0.85); }
      .mp-pcard.cash-flash-gain { animation: mpGainFlash 0.65s ease; }
      .mp-pcard.cash-flash-loss { animation: mpLossFlash 0.65s ease; }
      @keyframes mpGainFlash { 0%,100% {} 35% { box-shadow: 0 0 28px rgba(22, 163, 74, 0.9); border-color: #16a34a; } }
      @keyframes mpLossFlash { 0%,100% {} 35% { box-shadow: 0 0 28px rgba(220, 38, 38, 0.9); border-color: #dc2626; } }

      /* Emplacement du jeton « À TON TOUR » posé en haut de la carte */
      .mp-turn-slot {
        position: absolute; top: -15px; right: 10px;
        height: 26px; display: flex; align-items: center; justify-content: center;
        pointer-events: none; z-index: 10;
      }
      .mp-turn-medallion {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 3px 11px; border-radius: 99px;
        background: var(--hl-badge-bg, linear-gradient(135deg, #f59e0b, #ea580c));
        color: var(--hl-badge-txt, #ffffff);
        border: 2px solid #ffffff;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.42), 0 0 14px var(--hl-g, rgba(245, 158, 11, 0.7));
        font-size: 0.68rem; font-weight: 900; letter-spacing: 0.5px; white-space: nowrap;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
      }
      .mp-turn-medallion.landed {
        animation: mpTokenLand 0.42s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes mpTokenLand {
        0%   { transform: scale(1.65) rotate(-12deg); }
        60%  { transform: scale(0.92) rotate(4deg); }
        100% { transform: scale(1) rotate(0deg); }
      }

      /* Jeton volant pendant le passage d'un joueur au suivant */
      .mp-fly-turn-token {
        position: absolute; pointer-events: none; z-index: 1200;
        display: inline-flex; align-items: center; gap: 5px;
        padding: 5px 14px; border-radius: 99px;
        background: var(--hl-badge-bg, linear-gradient(135deg, #f59e0b, #ea580c));
        color: #ffffff;
        border: 2.5px solid #ffffff;
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.55), 0 0 24px var(--hl-g, rgba(245, 158, 11, 0.85));
        font-size: 0.78rem; font-weight: 900; letter-spacing: 0.6px; white-space: nowrap;
        will-change: transform, opacity;
      }
      .mp-spark {
        position: absolute; pointer-events: none; z-index: 1190;
        width: 8px; height: 8px; border-radius: 50%;
        background: #fef08a; box-shadow: 0 0 10px #facc15;
        animation: mpSparkFade 0.48s ease-out forwards;
      }
      @keyframes mpSparkFade {
        0%   { opacity: 0.95; transform: translate(-50%, -50%) scale(1.1); }
        100% { opacity: 0; transform: translate(-50%, -50%) scale(0.1); }
      }
      .mp-land-ring {
        position: absolute; pointer-events: none; z-index: 1185;
        width: 30px; height: 30px; border-radius: 50%;
        border: 3px solid var(--rc, #facc15);
        animation: mpRingBoom 0.52s ease-out forwards;
      }
      @keyframes mpRingBoom {
        0%   { opacity: 0.95; transform: translate(-50%, -50%) scale(0.4); }
        100% { opacity: 0; transform: translate(-50%, -50%) scale(3.4); }
      }

      .mp-pcard-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
      .mp-pcard-cash {
        font-family: ui-monospace, monospace; font-size: 1.04rem; font-weight: 900; color: #15803d;
      }
      .mp-pcard-cash.low { color: #dc2626; }
      .mp-seat-num {
        font-size: 0.65rem; font-weight: 900; padding: 1px 5px; border-radius: 5px;
        background: rgba(120, 72, 30, 0.14); color: #5c3a1d;
      }
      .mp-hand-meta {
        display: flex; gap: 5px; flex-wrap: wrap; align-items: center; font-size: 0.7rem; color: #374151; font-weight: 800;
      }
      .mp-mini-cards { display: flex; flex-wrap: wrap; gap: 3px; }
      .mp-prop-pill {
        display: inline-flex; align-items: center; gap: 2px;
        padding: 2px 6px; border-radius: 5px; font-size: 0.65rem; font-weight: 800;
        background: #ffffff; border: 1px solid #cbd5e1;
        border-top: 4px solid var(--gc); color: #111827; cursor: pointer;
        box-shadow: 0 1px 2px rgba(0,0,0,0.08);
      }
      .mp-prop-pill:hover { border-color: #111827; transform: translateY(-1px); }
      .mp-prop-pill.mort { opacity: 0.5; text-decoration: line-through; background: #e5e7eb; }

      /* === COUCHE FX BILLETS VOLANTS & JETON DE TOUR === */
      #mp-fx-layer {
        position: fixed; inset: 0; pointer-events: none; z-index: 1150; overflow: hidden;
      }
      .mp-shell:fullscreen #mp-fx-layer { position: absolute; }
      .mp-fly-bill {
        position: absolute; font-size: 1.55rem; line-height: 1;
        filter: drop-shadow(0 4px 8px rgba(0,0,0,0.45));
        will-change: transform, opacity;
      }
      .mp-fly-amt {
        position: absolute; padding: 4px 12px; border-radius: 99px;
        background: #14532d; border: 2px solid #facc15;
        color: #fef08a; font-family: ui-monospace, monospace; font-weight: 900; font-size: 1rem;
        white-space: nowrap; box-shadow: 0 6px 20px rgba(0,0,0,0.45);
        will-change: transform, opacity;
      }
      .mp-fly-amt.heist {
        border-color: #fef08a; background: linear-gradient(135deg, #b91c1c, #ea580c);
        color: #ffffff; font-size: 1.2rem; box-shadow: 0 0 28px rgba(220, 38, 38, 0.8);
      }
      .mp-delta-pop {
        position: absolute; font-family: ui-monospace, monospace; font-weight: 900; font-size: 1.15rem;
        text-shadow: 0 2px 6px rgba(0,0,0,0.75); white-space: nowrap;
        animation: mpDeltaFloat 1.25s ease-out forwards;
      }
      @keyframes mpDeltaFloat {
        0%   { opacity: 0; transform: translate(-50%, 6px) scale(0.8); }
        18%  { opacity: 1; transform: translate(-50%, -6px) scale(1.12); }
        100% { opacity: 0; transform: translate(-50%, -44px) scale(0.98); }
      }

      /* MODALES PARCHEMIN */
      .mp-modal-bg {
        position: fixed; inset: 0; z-index: 1250;
        background: rgba(15, 36, 20, 0.72); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .mp-shell:fullscreen .mp-modal-bg { position: absolute; }
      .mp-modal-bg.hidden { display: none; }
      .mp-modal-box {
        width: 100%; max-width: 560px; max-height: 88vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 11px;
        background: #fdfaf1 !important; color: #1f2937 !important;
        border: 3px solid #7c4d25 !important; border-radius: 14px !important; padding: 16px !important;
        box-shadow: 0 20px 50px rgba(0,0,0,0.5) !important;
      }
      .mp-modal-box input {
        background: #ffffff !important; color: #111827 !important;
        border: 1.5px solid #b89c78 !important; border-radius: 8px; padding: 6px 8px; width: 100%;
      }
      .mp-deed-head {
        padding: 12px; border-radius: 9px; text-align: center;
        background: var(--gc, #14532d); color: #ffffff; border: 2px solid #1f2937;
        text-shadow: 0 1px 3px rgba(0,0,0,0.65);
      }
      .mp-rent-table { display: flex; flex-direction: column; gap: 4px; font-size: 0.83rem; }
      .mp-rent-row {
        display: flex; justify-content: space-between; padding: 5px 9px; border-radius: 6px;
        background: #f3ede0; color: #1f2937;
      }
      .mp-rent-row.cur { background: #fef3c7; border: 1.5px solid #d97706; font-weight: 900; color: #78350f; }
      .mp-rule-item {
        padding: 10px 12px; border-radius: 9px; background: #f5efe2;
        border-left: 4px solid var(--rc, #15803d); font-size: 0.83rem; color: #1f2937; line-height: 1.42;
      }
      .mp-rule-item strong { display: block; color: var(--rc, #15803d); margin-bottom: 3px; font-size: 0.89rem; }
    </style>

    <div id="mp-shell" class="mp-shell">
      <!-- Branches d'arbres d'été dans les 4 coins du parc -->
      ${["tl", "tr", "bl", "br"].map((pos) => `
        <svg class="mp-foliage ${pos}" viewBox="0 0 180 150" fill="none">
          <path d="M-10,12 Q45,26 115,10" stroke="#4a2c14" stroke-width="5" stroke-linecap="round"/>
          <path d="M12,18 Q50,55 78,96" stroke="#4a2c14" stroke-width="3.5" stroke-linecap="round"/>
          <ellipse cx="44" cy="24" rx="28" ry="15" transform="rotate(-18 44 24)" fill="#166534"/>
          <ellipse cx="86" cy="18" rx="30" ry="14" transform="rotate(10 86 18)" fill="#15803d"/>
          <ellipse cx="128" cy="14" rx="24" ry="12" transform="rotate(-12 128 14)" fill="#22c55e" fill-opacity="0.88"/>
          <ellipse cx="32" cy="54" rx="26" ry="14" transform="rotate(28 32 54)" fill="#15803d"/>
          <ellipse cx="64" cy="64" rx="24" ry="13" transform="rotate(42 64 64)" fill="#16a34a"/>
          <ellipse cx="82" cy="96" rx="21" ry="11" transform="rotate(55 82 96)" fill="#4ade80" fill-opacity="0.82"/>
          <ellipse cx="18" cy="86" rx="22" ry="12" transform="rotate(-24 18 86)" fill="#14532d"/>
          <circle cx="96" cy="14" r="5" fill="#fef08a" fill-opacity="0.45"/>
          <circle cx="52" cy="48" r="4" fill="#fef08a" fill-opacity="0.38"/>
        </svg>
      `).join("")}

      <div id="mp-root"></div>
      <div id="mp-fx-layer"></div>

      <!-- MODALE ℹ️ RÈGLES -->
      <div id="mp-rules-modal" class="mp-modal-bg hidden">
        <div class="mp-modal-box">
          <div class="mp-topbar">
            <h3 style="margin:0;color:#78350f;">ℹ️ Règles — Monopoly D+</h3>
            <button type="button" id="mp-rules-close" class="mp-btn">✕ Fermer</button>
          </div>
          <div class="mp-rule-item" style="--rc:#15803d;">
            <strong>🎲 1. Lancer 3D façon Pokéball & Doubles</strong>
            Attrape les 2 dés directement sur le plateau, fais des cercles pour mettre de l'effet 🌀 et balance-les ! Passer par <strong>Départ</strong> = <strong>+200 €</strong> (<strong>+300 €</strong> pile dessus). Un <strong>Double</strong> fait rejouer — <strong>3 doubles d'affilée = Prison</strong>.
          </div>
          <div class="mp-rule-item" style="--rc:#c2410c;">
            <strong>🏨 2. Maisons (1 à 4) puis Hôtels (1 à 3 !)</strong>
            Possède toute une couleur pour doubler le loyer nu et construire uniformément : <strong>1 → 4 Maisons (🏠)</strong>, puis <strong>1 → 3 Hôtels (🏨🏨🏨)</strong> (jusqu'à <strong>5 000 €</strong> au Sommet du Pic de Nore !).
          </div>
          <div class="mp-rule-item" style="--rc:#b45309;">
            <strong>🌳 3. La Cagnotte au milieu (Parc Gratuit)</strong>
            Toutes les taxes (URSSAF, Carbone), cautions et amendes vont dans la <strong>Cagnotte au centre</strong>. Tomber sur <strong>🌳 Parc Gratuit</strong> rafle 100 % du pactole !
          </div>
          <div class="mp-rule-item" style="--rc:#b91c1c;">
            <strong>⛓️ 4. Prison</strong>
            Sortie via caution <strong>50 €</strong> (vers la cagnotte), carte <strong>🔑 Sortie de Prison</strong> ou <strong>Double</strong> en 3 essais.
          </div>
          <div class="mp-rule-item" style="--rc:#6d28d9;">
            <strong>🤝 5. Échanges, Hypothèque & Faillite</strong>
            Propose des échanges (terrains + cash) pendant ton tour. En cas de dette, vends des bâtiments (50 %) ou hypothèque des terrains (50 %), sinon <strong>💀 Faillite</strong>.
          </div>
        </div>
      </div>

      <!-- MODALE DYNAMIQUE (CASE / CONSTRUIRE / ÉCHANGE) -->
      <div id="mp-dyn-modal" class="mp-modal-bg hidden">
        <div id="mp-dyn-box" class="mp-modal-box"></div>
      </div>
    </div>
  `;

  const shellEl = container.querySelector("#mp-shell");
  shellEl.style.setProperty("--wood-tex", `url("${textures.wood}")`);
  shellEl.style.setProperty("--grass-tex", `url("${textures.grass}")`);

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
  // COORDONNÉES & ANIMATIONS (JETON DE TOUR + BILLETS VOLANTS)
  // =========================================================
  function rectToFxCenter(el) {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    const isFs = document.fullscreenElement === shellEl;
    const base = isFs ? shellEl.getBoundingClientRect() : { left: 0, top: 0 };
    return {
      cx: r.left - base.left + r.width / 2,
      cy: r.top - base.top + r.height / 2,
      el
    };
  }

  function getTurnSlotPoint(pid) {
    if (!pid) return null;
    const slotEl = root.querySelector(`[data-turn-slot="${pid}"]`) || root.querySelector(`[data-seat-id="${pid}"]`);
    return rectToFxCenter(slotEl);
  }

  function animateTurnTokenPass(fromPt, toPid, hl) {
    const toPt = getTurnSlotPoint(toPid);
    if (!fromPt || !toPt) return;

    const destMedallion = root.querySelector(`[data-turn-slot="${toPid}"] .mp-turn-medallion`);
    if (destMedallion) destMedallion.style.visibility = "hidden";

    const flyer = document.createElement("div");
    flyer.className = "mp-fly-turn-token";
    flyer.style.setProperty("--hl-badge-bg", hl.badgeBg);
    flyer.style.setProperty("--hl-g", hl.glow);
    flyer.textContent = "🎯 À TON TOUR";
    fxLayer.appendChild(flyer);

    fx.turnPass();

    const startT = performance.now();
    const dur = 640;
    const midX = (fromPt.cx + toPt.cx) / 2;
    const midY = Math.min(fromPt.cy, toPt.cy) - 85;
    let lastSparkT = 0;

    const step = (now) => {
      const u = Math.min(1, (now - startT) / dur);
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const inv = 1 - ease;
      const x = inv * inv * fromPt.cx + 2 * inv * ease * midX + ease * ease * toPt.cx;
      const y = inv * inv * fromPt.cy + 2 * inv * ease * midY + ease * ease * toPt.cy;
      const sc = 1 + Math.sin(ease * Math.PI) * 0.42;
      const rot = Math.sin(ease * Math.PI * 2) * 14;

      flyer.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;

      if (now - lastSparkT > 65 && u < 0.92) {
        lastSparkT = now;
        const sp = document.createElement("div");
        sp.className = "mp-spark";
        sp.style.left = `${x + (Math.random() - 0.5) * 14}px`;
        sp.style.top = `${y + (Math.random() - 0.5) * 10}px`;
        fxLayer.appendChild(sp);
        setTimeout(() => sp.remove(), 500);
      }

      if (u < 1) {
        requestAnimationFrame(step);
      } else {
        flyer.remove();
        const curMed = root.querySelector(`[data-turn-slot="${toPid}"] .mp-turn-medallion`);
        if (curMed) {
          curMed.style.visibility = "";
          curMed.classList.remove("landed");
          void curMed.offsetWidth;
          curMed.classList.add("landed");
        }
        const ring = document.createElement("div");
        ring.className = "mp-land-ring";
        ring.style.left = `${toPt.cx}px`;
        ring.style.top = `${toPt.cy}px`;
        ring.style.setProperty("--rc", hl.border);
        fxLayer.appendChild(ring);
        setTimeout(() => ring.remove(), 550);
      }
    };
    requestAnimationFrame(step);
  }

  function getAnchorRect(anchorKey) {
    let el = null;
    if (anchorKey === "bank") el = root.querySelector("#mp-bank-anchor");
    else if (anchorKey === "pot") el = root.querySelector("#mp-pot-anchor");
    else if (anchorKey) el = root.querySelector(`[data-seat-id="${anchorKey}"]`);
    if (!el) el = root.querySelector("#mp-board-wrap");
    return rectToFxCenter(el);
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

    if (tr.fromAnchor && tr.fromAnchor !== "bank" && tr.fromAnchor !== "pot") {
      spawnDeltaPop(tr.fromAnchor, `-${fmtEur(tr.amount)}`, "#ef4444");
    }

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

    setTimeout(() => {
      if (tr.toAnchor && tr.toAnchor !== "bank") {
        spawnDeltaPop(tr.toAnchor, `+${fmtEur(tr.amount)}`, isJackpot ? "#facc15" : "#4ade80");
      }
    }, 640);
  }

  function playTransferBatch(batch) {
    if (!batch || !Array.isArray(batch.items) || batch.items.length === 0) return;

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
  function cloneState(st) { return JSON.parse(JSON.stringify(st)); }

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

  function beginTransferBatch(st) { st._pendingTransfers = []; }

  function pushTransfer(st, { fromId = null, toId = null, fromAnchor = "bank", toAnchor = "bank", fromLabel = "🏦 Banque", toLabel = "💰 Cagnotte", amount, reason, forceTier = null }) {
    if (!amount || amount <= 0) return;
    const fP = fromId ? st.players?.[fromId] : null;
    const tP = toId ? st.players?.[toId] : null;
    const tier = forceTier || (amount >= 800 ? "heist" : (amount >= 300 ? "heavy" : "normal"));
    const item = {
      fromAnchor: fromId || fromAnchor,
      toAnchor: toId || toAnchor,
      fromName: fP ? `${TOKEN_BY_ID[fP.token]?.icon || ""} ${fP.name}` : fromLabel,
      fromColor: fP?.color || "#374151",
      toName: tP ? `${TOKEN_BY_ID[tP.token]?.icon || ""} ${tP.name}` : toLabel,
      toColor: tP?.color || "#b45309",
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
        pushLog(st, `🌳 ${p.name} fait une pause au soleil au Parc Gratuit.`);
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
            pushTransfer(st, { fromId: oid, toId: pid, amount: take, reason: "Tournée au Paris" });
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
            pushTransfer(st, { fromId: pid, toId: oid, amount: card.amount, reason: "Tournée au BBC" });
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
      accentColor: getContrastHighlight(curP.color).border,
      rollerName: curP.name,
      rollerColor: curP.color || "#d97706",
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
    lastRenderedTurnPid = null;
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
      logs: [{ id: `lg_${now}`, text: `🌳 Partie lancée au parc ! ${playersObj[order[0]].name} commence avec ${fmtEur(cfgStartCash)} !` }]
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

  // --- MODALES DYNAMIQUES (TITRE / CONSTRUIRE / ÉCHANGE) ---
  function renderDynModal() {
    const st = latestState;
    if (!st || st.phase !== "playing") { closeDynModal(); return; }

    if (inspectSqIdx !== null) {
      const sq = BOARD[inspectSqIdx];
      const pr = st.properties?.[String(sq.i)];
      const ownerP = pr?.owner ? st.players?.[pr.owner] : null;
      const gCol = sq.group ? GROUP_COLORS[sq.group]?.hex : "#14532d";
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
          <div style="font-size:0.76rem;color:#6b7280;display:flex;justify-content:space-between;">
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
        rentHtml = `<p style="text-align:center;color:#4b5563;font-size:0.84rem;margin:4px 0;">Case spéciale du plateau Monopoly D+.</p>`;
      }

      dynBox.innerHTML = `
        <div class="mp-deed-head" style="--gc:${gCol};">
          <div style="font-size:0.7rem;font-weight:800;opacity:0.9;letter-spacing:0.6px;">${sq.group ? GROUP_COLORS[sq.group].name.toUpperCase() : "CASE SPÉCIALE"}</div>
          <h3 style="margin:3px 0 0;font-size:1.18rem;">${sq.icon || ""} ${ctx.esc(sq.name)}</h3>
          ${sq.price ? `<div style="font-size:0.84rem;font-weight:900;margin-top:3px;">Prix : ${fmtEur(sq.price)} • Hypothèque : ${fmtEur(sq.price / 2)}</div>` : ""}
        </div>

        <div style="text-align:center;font-size:0.84rem;font-weight:800;">
          ${ownerP
            ? `Propriétaire : <strong style="color:${ownerP.color};">${TOKEN_BY_ID[ownerP.token]?.icon || ""} ${ctx.esc(ownerP.name)}</strong> ${pr.mortgaged ? "🔒 (HYPOTHÉQUÉE)" : ""}`
            : (sq.price ? `<span style="color:#15803d;">Terrain libre à l'achat</span>` : "")}
        </div>

        ${rentHtml}

        ${isMineAndMyTurn && sq.price ? `
          <div class="mp-row" style="justify-content:center;padding-top:4px;">
            ${sq.type === "prop" ? `
              <button type="button" id="mp-d-build" class="mp-btn green" ${bChk.ok ? "" : "disabled"} title="${bChk.why || ""}">
                🏗️ Construire ${bChk.ok ? `(${fmtEur(bChk.cost)})` : ""}
              </button>
              <button type="button" id="mp-d-sell" class="mp-btn" ${sChk.ok ? "" : "disabled"}>
                🔨 Vendre bâtiment ${sChk.ok ? `(+${fmtEur(sChk.refund)})` : ""}
              </button>
            ` : ""}
            <button type="button" id="mp-d-mort" class="mp-btn">
              ${pr.mortgaged ? `🔓 Lever hypothèque (-${fmtEur(sq.price * 0.55)})` : `🏦 Hypothéquer (+${fmtEur(sq.price / 2)})`}
            </button>
          </div>
          ${sq.type === "prop" && !bChk.ok && bChk.why ? `<small style="text-align:center;color:#6b7280;">💡 ${ctx.esc(bChk.why)}</small>` : ""}
        ` : ""}

        <button type="button" id="mp-dyn-close" class="mp-btn">Fermer</button>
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
          <h3 style="margin:0;color:#78350f;">🏗️ Gérer mes Propriétés (${fmtEur(st.players?.[ctx.myId]?.cash)})</h3>
          <button type="button" id="mp-dyn-close" class="mp-btn">✕ Fermer</button>
        </div>
        ${myProps.length === 0 ? `<p style="color:#4b5563;font-size:0.86rem;">Tu ne possèdes aucune propriété pour le moment.</p>` : `
          <div style="display:flex;flex-direction:column;gap:7px;">
            ${myProps.map((item) => {
              const gc = GROUP_COLORS[item.sq.group]?.hex || "#64748b";
              const bChk = canBuildOn(st, ctx.myId, item.idx);
              const sChk = canSellBuildOn(st, ctx.myId, item.idx);
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:10px;background:#f5efe2;border-left:5px solid ${gc};">
                  <div>
                    <div style="font-weight:900;font-size:0.86rem;color:#111827;">${ctx.esc(item.sq.name)} ${item.mortgaged ? "🔒" : levelBadge(item.level)}</div>
                    <small style="color:#4b5563;">Loyer actuel : <strong>${fmtEur(computeRent(st, item.idx, 7))}</strong></small>
                  </div>
                  <div class="mp-row" style="gap:5px;">
                    ${item.sq.type === "prop" ? `
                      <button type="button" class="mp-btn ${bChk.ok ? "green" : ""}" data-mg-b="${item.idx}" ${bChk.ok ? "" : "disabled"} title="${bChk.why || ""}">
                        +${item.level >= 4 ? "🏨" : "🏠"} ${bChk.ok ? fmtEur(bChk.cost) : ""}
                      </button>
                      ${(item.level || 0) > 0 ? `<button type="button" class="mp-btn" data-mg-s="${item.idx}" ${sChk.ok ? "" : "disabled"}>🔨 +${sChk.refund || 0}€</button>` : ""}
                    ` : ""}
                    <button type="button" class="mp-btn" data-mg-m="${item.idx}">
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
          <h3 style="margin:0;color:#6d28d9;">🤝 Proposer un Échange</h3>
          <button type="button" id="mp-dyn-close" class="mp-btn">✕ Fermer</button>
        </div>

        <div class="mp-row">
          <strong style="font-size:0.82rem;color:#4b5563;">Avec :</strong>
          ${others.map((o) => `
            <button type="button" class="mp-chip ${tradeDraft.toId === o.id ? "active" : ""}" data-tr-to="${o.id}">
              ${TOKEN_BY_ID[o.token]?.icon || ""} ${ctx.esc(o.name)} (${fmtEur(o.cash)})
            </button>
          `).join("")}
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div style="padding:10px;border-radius:10px;background:#f3ede0;">
            <strong style="font-size:0.8rem;color:#15803d;">Tu donnes :</strong>
            <div class="mp-row" style="margin:6px 0;">
              ${myProps.length > 0 ? myProps.map((p) => `
                <button type="button" class="mp-chip ${tradeDraft.giveProps.includes(p.idx) ? "active" : ""}" style="border-top:3px solid ${GROUP_COLORS[p.sq.group]?.hex || "#111"};" data-tr-gp="${p.idx}">
                  ${ctx.esc(p.sq.short)}
                </button>
              `).join("") : `<small style="color:#6b7280;">Aucun terrain nu</small>`}
            </div>
            <label style="font-size:0.74rem;color:#4b5563;font-weight:700;">Cash offert (€) :</label>
            <input id="mp-tr-gc" type="number" min="0" max="${st.players[ctx.myId]?.cash || 0}" step="50" value="${tradeDraft.giveCash}" />
          </div>

          <div style="padding:10px;border-radius:10px;background:#f3ede0;">
            <strong style="font-size:0.8rem;color:#b45309;">Tu demandes :</strong>
            <div class="mp-row" style="margin:6px 0;">
              ${theirProps.length > 0 ? theirProps.map((p) => `
                <button type="button" class="mp-chip ${tradeDraft.askProps.includes(p.idx) ? "active" : ""}" style="border-top:3px solid ${GROUP_COLORS[p.sq.group]?.hex || "#111"};" data-tr-ap="${p.idx}">
                  ${ctx.esc(p.sq.short)}
                </button>
              `).join("") : `<small style="color:#6b7280;">Aucun terrain nu</small>`}
            </div>
            <label style="font-size:0.74rem;color:#4b5563;font-weight:700;">Cash demandé (€) :</label>
            <input id="mp-tr-ac" type="number" min="0" max="${st.players[tradeDraft.toId]?.cash || 0}" step="50" value="${tradeDraft.askCash}" />
          </div>
        </div>

        <button type="button" id="mp-tr-send" class="mp-btn green" style="padding:10px;font-size:0.9rem;">🤝 ENVOYER LA PROPOSITION</button>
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

  // --- PILOTAGE DES BOTS IA ---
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
    }, 1050);
  }

  // --- CARTE D'UN JOUEUR AUTOUR DE LA TABLE (AVEC JETON DE TOUR & SURBRILLANCE CONTRASTÉE) ---
  function renderPlayerSeatCard(st, pid, isEnded) {
    const p = st.players?.[pid];
    if (!p) return "";
    const tok = TOKEN_BY_ID[p.token]?.icon || "🎩";
    const owned = getOwnedPropsOf(st, pid);
    const handCount = owned.length + (p.jailCards || 0);
    const isCur = pid === st.turnPlayerId && !isEnded;
    const seatOrderNum = (st.order || []).indexOf(pid) + 1;
    const sqHere = BOARD[p.pos];
    const hl = getContrastHighlight(p.color);

    const cardStyle = [
      `--pc:${p.color}`,
      `--hl-b:${hl.border}`,
      `--hl-g:${hl.glow}`,
      `--hl-bg:${hl.bg}`,
      `--hl-badge-bg:${hl.badgeBg}`,
      `--hl-badge-txt:${hl.badgeText}`
    ].join(";");

    return `
      <div class="mp-pcard ${isCur ? "cur" : ""} ${p.bankrupt ? "bankrupt" : ""}" style="${cardStyle};" data-seat-id="${pid}">
        <div class="mp-turn-slot" data-turn-slot="${pid}">
          ${isCur ? `<div class="mp-turn-medallion">🎯 À TON TOUR</div>` : ""}
        </div>

        <div class="mp-pcard-top">
          <div class="mp-row" style="gap:6px;min-width:0;">
            <span class="mp-seat-num">#${seatOrderNum}</span>
            ${avatarHTML(p, 28)}
            <span style="font-size:1.22rem;line-height:1;">${tok}</span>
            <div style="min-width:0;">
              <div style="font-weight:900;font-size:0.86rem;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:115px;">
                ${ctx.esc(p.name)} ${p.isBot ? "🤖" : ""}
              </div>
              <div style="font-size:0.66rem;color:#4b5563;font-weight:700;">
                ${p.bankrupt ? "💀 Faillite" : `${p.inJail ? "⛓️ Prison" : `📍 ${ctx.esc(sqHere?.short || "")}`}`}
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div class="mp-pcard-cash ${p.cash < 150 ? "low" : ""}">${fmtEur(p.cash)}</div>
          </div>
        </div>

        <div class="mp-hand-meta">
          <span>🃏 ${handCount} carte${handCount > 1 ? "s" : ""}</span>
          <span>• 🏠 ${owned.length}</span>
          ${(p.jailCards || 0) > 0 ? `<span style="color:#15803d;">• 🔑×${p.jailCards}</span>` : ""}
        </div>

        ${owned.length > 0 ? `
          <div class="mp-mini-cards">
            ${owned.map((item) => `
              <button type="button" class="mp-prop-pill ${item.mortgaged ? "mort" : ""}"
                      style="--gc:${GROUP_COLORS[item.sq.group]?.hex || "#111"};"
                      data-inspect="${item.idx}" title="Cliquer pour voir le loyer">
                <span>${ctx.esc(item.sq.short)}</span>
                ${item.level > 0 ? `<span>${levelBadge(item.level)}</span>` : ""}
              </button>
            `).join("")}
          </div>
        ` : `<small style="font-size:0.66rem;color:#6b7280;">Aucune carte encore</small>`}
      </div>
    `;
  }

  // --- RENDU PRINCIPAL ---
  function render() {
    const st = latestState;
    const isHost = ctx.isHost();

    // PHASE 1 : LOBBY SUR LA TABLE EN CHÊNE DANS LE PARC
    if (!st || !st.phase || st.phase === "setup") {
      clearTimeout(botTimer);
      clearTimeout(staleThrowTimer);
      stopHopAnimation();
      dice3d.hide();
      closeDynModal();
      lastRenderedTurnPid = null;

      const humans = Object.values(ctx.getPlayers());
      const picks = st?.picks || {};
      const myToken = picks[ctx.myId] || "";
      const takenByOther = new Map();
      humans.forEach((p) => {
        if (p.id !== ctx.myId && picks[p.id]) takenByOther.set(picks[p.id], p.name);
      });
      const totalWithBots = humans.length + (cfgBots > 0 ? cfgBots : (humans.length < 2 ? 2 : 0));

      root.innerHTML = `
        <div class="mp-wood-table">
          <div class="mp-wood-header">
            <div>
              <strong style="color:#fde68a;font-size:1.06rem;">🌳 MONOPOLY D+ — ÉDITION PARC D'ÉTÉ</strong>
              <div style="font-size:0.75rem;color:#f5deb3;">Installez-vous autour de la table en bois et choisissez votre pion !</div>
            </div>
            <div class="mp-row">
              <button type="button" id="mp-fs-btn" class="mp-btn dark-wood">⛶ Plein écran</button>
              <button type="button" id="mp-btn-rules" class="mp-info-btn" title="Règles exactes">i</button>
            </div>
          </div>

          <div class="mp-parchment">
            <h3 style="margin:0;color:#14532d;font-size:0.95rem;">1. Choisis ton pion (${humans.length} joueur${humans.length > 1 ? "s" : ""} autour de la table)</h3>

            <div class="mp-token-grid">
              ${TOKENS.map((t) => {
                const isMine = myToken === t.id;
                const otherName = takenByOther.get(t.id);
                return `
                  <button type="button" class="mp-token-btn ${isMine ? "mine" : ""} ${otherName ? "taken" : ""}" data-tok="${t.id}" ${otherName ? "disabled" : ""}>
                    <span class="mp-token-icon">${t.icon}</span>
                    <strong style="font-size:0.8rem;">${t.name}</strong>
                    <small style="font-size:0.68rem;color:${isMine ? "#15803d" : "#6b7280"};font-weight:700;">
                      ${isMine ? "✓ TON PION" : (otherName ? `Pris (${ctx.esc(otherName)})` : "Libre")}
                    </small>
                  </button>
                `;
              }).join("")}
            </div>

            <div class="mp-row" style="padding:8px 10px;border-radius:10px;background:#f2ead8;border:1px solid #d6c3a5;">
              <strong style="font-size:0.78rem;color:#78350f;">👥 À table :</strong>
              ${humans.map((p) => `
                <span style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:99px;background:#ffffff;border:1px solid #d6c3a5;font-size:0.78rem;font-weight:800;color:#111827;">
                  ${avatarHTML(p, 20)}
                  <span>${ctx.esc(p.name)}</span>
                  <span>${TOKEN_BY_ID[picks[p.id]]?.icon || "⏳"}</span>
                </span>
              `).join("")}
            </div>

            ${isHost ? `
              <div class="mp-row" style="justify-content:space-between;padding:10px 12px;border-radius:11px;background:#f2ead8;border:1px solid #d6c3a5;">
                <div class="mp-row">
                  <strong style="font-size:0.78rem;color:#78350f;">💵 Cash départ :</strong>
                  ${[1500, 2000, 3000].map((v) => `<button type="button" class="mp-chip ${cfgStartCash === v ? "active" : ""}" data-cash="${v}">${fmtEur(v)}</button>`).join("")}
                </div>
                <div class="mp-row">
                  <strong style="font-size:0.78rem;color:#78350f;">💰 Cagnotte :</strong>
                  ${[0, 200, 500].map((v) => `<button type="button" class="mp-chip ${cfgStartPot === v ? "active" : ""}" data-pot="${v}">${fmtEur(v)}</button>`).join("")}
                </div>
                <div class="mp-row">
                  <strong style="font-size:0.78rem;color:#78350f;">🤖 Bots :</strong>
                  ${[0, 1, 2, 3].map((b) => `<button type="button" class="mp-chip ${cfgBots === b ? "active" : ""}" data-bots="${b}">${b === 0 ? "Auto" : `+${b}`}</button>`).join("")}
                </div>
              </div>

              <button type="button" id="mp-launch" class="mp-btn primary" style="padding:12px;font-size:0.96rem;">
                🎩 LANCER LA PARTIE AU PARC (${totalWithBots} JOUEURS • DÉS 3D)
              </button>
            ` : `<p style="text-align:center;color:#6b7280;font-size:0.84rem;margin:4px 0;">Choisis ton pion ci-dessus ! En attente de l'hôte (👑)...</p>`}
          </div>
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

    // PHASE 2 & 3 : TABLE EN CHÊNE EN DIRECT
    const isEnded = st.phase === "ended";
    if (isEnded) publishWinScore(st);

    const curPid = st.turnPlayerId;
    const curP = st.players?.[curPid];
    const curHl = getContrastHighlight(curP?.color);

    // Capture la position du jeton « À TON TOUR » AVANT le re-render si le tour vient de changer !
    let pendingTokenFlight = null;
    if (!isEnded && lastRenderedTurnPid && curPid && lastRenderedTurnPid !== curPid) {
      const fromPt = getTurnSlotPoint(lastRenderedTurnPid);
      if (fromPt) pendingTokenFlight = { fromPt, toPid: curPid, hl: curHl };
    }

    let newMoveToAnimate = null;
    if (st.lastMove?.id && st.lastMove.id !== lastMoveAnimId) {
      lastMoveAnimId = st.lastMove.id;
      if (serverNow() - (st.lastMove.ts || 0) < 9000) {
        newMoveToAnimate = st.lastMove;
        visualPosOverrides[st.lastMove.playerId] = st.lastMove.fromPos;
      }
    }

    let newTransferBatch = null;
    if (st.transferBatch?.id && st.transferBatch.id !== lastTransferBatchId) {
      lastTransferBatchId = st.transferBatch.id;
      if (serverNow() - (st.transferBatch.ts || 0) < 9000) {
        newTransferBatch = st.transferBatch;
      }
    }

    const amTurn = !isEnded && myTurnAllowed(st);
    const curSq = curP ? BOARD[curP.pos] : BOARD[0];
    const isRollingNow = Boolean(st.activeThrow);

    const orderBarHtml = (st.order || []).map((pid, idx) => {
      const p = st.players?.[pid];
      if (!p) return "";
      const isCur = pid === curPid && !isEnded;
      const pHl = getContrastHighlight(p.color);
      const arrow = idx < st.order.length - 1 ? `<span class="mp-order-arrow">➔</span>` : "";
      return `
        <span class="mp-order-pill ${isCur ? "cur" : ""} ${p.bankrupt ? "dead" : ""}"
              style="--hl-b:${pHl.border};--hl-g:${pHl.glow};--hl-bg:${pHl.bg};">
          <span>${idx + 1}.</span>
          <span>${TOKEN_BY_ID[p.token]?.icon || "🎩"}</span>
          <span style="color:#111827;">${ctx.esc(p.name)}</span>
          ${isCur ? "<span>🎯</span>" : ""}
        </span>${arrow}
      `;
    }).join("");

    const seats = computeTableSeats(st.order || [], ctx.myId);
    const hasSideSeats = seats.left.length > 0 || seats.right.length > 0;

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
          <div class="mp-sq-name" style="color:#7f1d1d;">${sq.short}</div>
        `;
      } else {
        inner = `
          ${sq.type === "prop" ? `<div class="mp-band" style="background:${gCol};">${levelBadge(pr?.level)}</div>` : `<div style="font-size:clamp(0.82rem,1.4vw,1.1rem);margin-top:2px;">${sq.icon || ""}</div>`}
          <div class="mp-sq-name">${sq.short}</div>
          <div class="mp-sq-price">${sq.price ? `${sq.price} €` : (sq.amount ? `-${sq.amount} €` : "")}</div>
        `;
      }

      const tokHtml = `
        <div class="mp-sq-tokens" data-sq-tokens="${sq.i}">
          ${playersHere.map((pl) => {
            const pHl = getContrastHighlight(pl.color);
            return `
              <span class="mp-board-tok ${pl.id === curPid && !isEnded ? "cur" : ""}"
                    data-token-pid="${pl.id}"
                    style="--ptc:${pl.color};--hl-b:${pHl.border};--hl-g:${pHl.glow};--hl-bg:${pHl.bg};"
                    title="${ctx.esc(pl.name)}${pl.inJail ? " (En Prison)" : ""}">
                ${TOKEN_BY_ID[pl.token]?.icon || "🎩"}
              </span>
            `;
          }).join("")}
        </div>
      `;

      const ownerMark = ownerP
        ? `<span class="mp-owner-dot" style="background:${ownerP.color};" title="Propriété de ${ctx.esc(ownerP.name)}"></span>`
        : "";

      const cornerTypeCls = sq.type === "go" ? "sq-go" : (sq.type === "jail" ? "sq-jail" : (sq.type === "park" ? "sq-park" : (sq.type === "gojail" ? "sq-gojail" : "")));

      return `
        <div class="mp-sq ${side === "corner" ? `corner ${cornerTypeCls}` : ""} ${pr?.mortgaged ? "mortgaged" : ""} ${activeDisplayPos === sq.i ? "active-pos" : ""}"
             style="grid-row:${r};grid-column:${c};--active-hl:${curHl.border};${ownerP ? `box-shadow:inset 0 0 0 2.5px ${ownerP.color};` : ""}"
             data-inspect="${sq.i}">
          ${inner}
          ${ownerMark}
          ${tokHtml}
        </div>
      `;
    }).join("");

    let centerActionHtml = "";
    if (isEnded) {
      const winP = st.winnerId ? st.players?.[st.winnerId] : null;
      centerActionHtml = `
        <div class="mp-turn-banner" style="--tc:#b45309;">
          <div style="font-size:2rem;">🏆</div>
          <strong style="color:#92400e;font-size:1.05rem;">VICTOIRE DE ${ctx.esc(winP?.name?.toUpperCase() || "?")} !</strong>
          <small style="color:#4b5563;font-weight:700;">Patrimoine : ${fmtEur(computeNetWorth(st, st.winnerId))}</small>
          ${isHost ? `
            <div class="mp-row" style="justify-content:center;">
              <button type="button" id="mp-replay" class="mp-btn green">🔄 Rejouer</button>
              <button type="button" id="mp-to-setup" class="mp-btn">⚙️ Changer pions</button>
            </div>
          ` : ""}
        </div>
      `;
    } else if (curP) {
      const curTok = TOKEN_BY_ID[curP.token]?.icon || "🎩";
      let btns = "";

      if (isRollingNow) {
        btns = `<div style="font-size:0.82rem;color:#b45309;font-weight:900;">🎲 ${ctx.esc(curP.name)} lance les dés 3D sur le plateau...</div>`;
      } else if (amTurn) {
        if (st.turnStep === "roll") {
          if (curP.inJail) {
            btns = `
              <div class="mp-row" style="justify-content:center;">
                <button type="button" id="mp-act-roll" class="mp-btn primary">🎲 Lancer 3D — Double (${(curP.jailTurns || 0) + 1}/3)</button>
                <button type="button" id="mp-act-jailpay" class="mp-btn" ${curP.cash >= 50 ? "" : "disabled"}>💸 Caution 50 €</button>
                ${(curP.jailCards || 0) > 0 ? `<button type="button" id="mp-act-jailcard" class="mp-btn green">🔑 Carte</button>` : ""}
              </div>
            `;
          } else {
            btns = `
              <div class="mp-row" style="justify-content:center;">
                <button type="button" id="mp-act-roll" class="mp-btn primary" style="padding:8px 15px;font-size:0.86rem;">🎲 LANCER LES 2 DÉS (3D)</button>
                <button type="button" id="mp-act-manage" class="mp-btn">🏗️ Gérer</button>
                <button type="button" id="mp-act-trade" class="mp-btn">🤝 Échanger</button>
              </div>
            `;
          }
        } else if (st.turnStep === "buy") {
          btns = `
            <div style="font-size:0.8rem;color:#111827;font-weight:800;">${ctx.esc(curSq.name)} est libre (${fmtEur(curSq.price)}) !</div>
            <div class="mp-row" style="justify-content:center;">
              <button type="button" id="mp-act-buy" class="mp-btn green">💰 Acheter (${fmtEur(curSq.price)})</button>
              <button type="button" id="mp-act-skipbuy" class="mp-btn">⏭️ Passer</button>
            </div>
          `;
        } else if (st.turnStep === "debt" && st.pendingDebt) {
          const canPay = curP.cash >= st.pendingDebt.amount;
          btns = `
            <div style="font-size:0.78rem;color:#b91c1c;font-weight:900;">🚨 DETTE : ${fmtEur(st.pendingDebt.amount)} (${ctx.esc(st.pendingDebt.reason)})</div>
            <div class="mp-row" style="justify-content:center;">
              <button type="button" id="mp-act-paydebt" class="mp-btn green" ${canPay ? "" : "disabled"}>💸 Payer ${fmtEur(st.pendingDebt.amount)}</button>
              <button type="button" id="mp-act-manage" class="mp-btn">🏗️ Vendre / Hypothéquer</button>
              <button type="button" id="mp-act-bankrupt" class="mp-btn danger">💀 Faillite</button>
            </div>
          `;
        } else if (st.turnStep === "end") {
          btns = `
            <div class="mp-row" style="justify-content:center;">
              <button type="button" id="mp-act-end" class="mp-btn green">
                ${st.canRollAgain && !curP.inJail ? "⚡ DOUBLE — RELANCER !" : "▶ FIN DE TOUR"}
              </button>
              <button type="button" id="mp-act-manage" class="mp-btn">🏗️ Construire</button>
              <button type="button" id="mp-act-trade" class="mp-btn">🤝 Échanger</button>
            </div>
          `;
        }
      } else {
        btns = `<div style="font-size:0.78rem;color:#4b5563;font-weight:700;">${curP.isBot ? "🤖 Le Bot réfléchit..." : `⏳ En attente de ${ctx.esc(curP.name)}...`}</div>`;
      }

      const tr = st.pendingTrade;
      let tradeBanner = "";
      if (tr) {
        const pf = st.players[tr.fromId], pt = st.players[tr.toId];
        const gNames = (tr.giveProps || []).map((i) => BOARD[i]?.short).join(", ");
        const aNames = (tr.askProps || []).map((i) => BOARD[i]?.short).join(", ");
        tradeBanner = `
          <div style="width:100%;padding:7px;border-radius:9px;background:#f3e8ff;border:1.5px solid #7c3aed;font-size:0.75rem;color:#3b0764;">
            <strong>🤝 ${ctx.esc(pf?.name || "")} ⇄ ${ctx.esc(pt?.name || "")}</strong><br/>
            <span>Donne : ${gNames || "—"} ${tr.giveCash ? `+ ${fmtEur(tr.giveCash)}` : ""} • Demande : ${aNames || "—"} ${tr.askCash ? `+ ${fmtEur(tr.askCash)}` : ""}</span>
            ${tr.toId === ctx.myId ? `
              <div class="mp-row" style="justify-content:center;margin-top:5px;">
                <button type="button" id="mp-tr-yes" class="mp-btn green">✅ Accepter</button>
                <button type="button" id="mp-tr-no" class="mp-btn danger">❌ Refuser</button>
              </div>
            ` : (tr.fromId === ctx.myId ? `<div style="margin-top:4px;"><button type="button" id="mp-tr-no" class="mp-btn">Annuler</button></div>` : "")}
          </div>
        `;
      }

      centerActionHtml = `
        <div class="mp-turn-banner" style="--tc:${curHl.border};">
          <div style="font-size:0.82rem;font-weight:900;color:#111827;">
            ${curTok} TOUR DE <span style="color:${curP.color};">${ctx.esc(curP.name.toUpperCase())}</span> ${curP.inJail ? "⛓️ (PRISON)" : ""}
          </div>
          ${btns}
          ${tradeBanner}
        </div>
      `;
    }

    const lt = st.lastTransfer;
    const transferHtml = lt ? `
      <div class="mp-transfer-box ${lt.tier}">
        ${lt.tier === "heist" ? `<div style="font-size:0.68rem;font-weight:900;color:#b91c1c;letter-spacing:1px;">🚨 SOMME ASTRONOMIQUE ! 🚨</div>` : ""}
        <div class="mp-transfer-flow">
          <span style="color:#1f2937;">${ctx.esc(lt.fromName)}</span>
          <span style="color:#6b7280;">──►</span>
          <span class="mp-transfer-amt">💸 ${fmtEur(lt.amount)}</span>
          <span style="color:#6b7280;">──►</span>
          <span style="color:#1f2937;">${ctx.esc(lt.toName)}</span>
        </div>
        <div style="font-size:0.68rem;color:#4b5563;font-weight:700;margin-top:1px;">${ctx.esc(lt.reason)}</div>
      </div>
    ` : `<div class="mp-transfer-box"><small style="color:#4b5563;font-weight:700;">Les billets & loyers volent ici en direct 💸</small></div>`;

    root.innerHTML = `
      <div class="mp-wood-table">
        <div class="mp-wood-header">
          <div class="mp-row">
            <strong style="color:#fde68a;font-size:1rem;">🌳 Monopoly D+ · Table du Parc</strong>
            ${!st.players?.[ctx.myId] ? `<span style="padding:2px 8px;border-radius:99px;background:rgba(255,255,255,0.18);font-size:0.72rem;font-weight:800;">👀 SPECTATEUR</span>` : ""}
          </div>
          <div class="mp-row">
            <button type="button" id="mp-fs-btn" class="mp-btn dark-wood">⛶ ${document.fullscreenElement === shellEl ? "Quitter plein écran" : "Plein écran"}</button>
            <button type="button" id="mp-btn-rules" class="mp-info-btn" title="Règles exactes">i</button>
            ${isHost && !isEnded ? `<button type="button" id="mp-close-worth" class="mp-btn dark-wood">🏆 Clôturer</button>` : ""}
            ${isHost ? `<button type="button" id="mp-top-setup" class="mp-btn dark-wood">⚙️ Lobby</button>` : ""}
          </div>
        </div>

        <div class="mp-order-bar">
          <span style="font-size:0.72rem;font-weight:900;color:#78350f;">ORDRE :</span>
          ${orderBarHtml}
        </div>

        <div class="mp-table-grid ${hasSideSeats ? "" : "no-sides"}">
          ${seats.top.length > 0 ? `<div class="mp-seat-top">${seats.top.map((pid) => renderPlayerSeatCard(st, pid, isEnded)).join("")}</div>` : ""}
          ${seats.left.length > 0 ? `<div class="mp-seat-left">${seats.left.map((pid) => renderPlayerSeatCard(st, pid, isEnded)).join("")}</div>` : ""}

          <div class="mp-board-cell">
            <div id="mp-board-wrap" class="mp-board-wrap">
              ${squaresHtml}

              <div class="mp-center">
                <div class="mp-vintage-logo">MONOPOLY D+</div>

                <div class="mp-center-top">
                  <div id="mp-bank-anchor" class="mp-bank-anchor">🏦 BANQUE</div>
                  <div id="mp-pot-anchor" class="mp-pot-box">
                    <span>💰</span>
                    <span style="font-size:0.66rem;font-weight:900;color:#78350f;">PARC</span>
                    <span class="mp-pot-val">${fmtEur(st.pot || 0)}</span>
                  </div>
                </div>

                ${transferHtml}

                <div class="mp-mini-dice-row">
                  ${miniDiceSVG(st.lastRoll?.d1 || 1)}
                  ${miniDiceSVG(st.lastRoll?.d2 || 1)}
                  ${st.lastRoll?.rollerName ? `
                    <div style="text-align:left;font-size:0.72rem;line-height:1.2;">
                      <div style="font-weight:900;color:#111827;">${ctx.esc(st.lastRoll.rollerName)}</div>
                      <div style="color:${st.lastRoll.isDouble ? "#b45309" : "#374151"};font-weight:800;">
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

    // Mémorise le joueur actif et déclenche le vol du jeton « À TON TOUR » s'il vient de passer !
    lastRenderedTurnPid = isEnded ? null : curPid;
    if (pendingTokenFlight) {
      requestAnimationFrame(() => {
        animateTurnTokenPass(pendingTokenFlight.fromPt, pendingTokenFlight.toPid, pendingTokenFlight.hl);
      });
    }

    // Attache la surcouche de dés 3D transparents sur le plateau
    const boardEl = root.querySelector("#mp-board-wrap");
    if (boardEl) dice3d.attach(boardEl);

    clearTimeout(staleThrowTimer);
    if (st.activeThrow && st.activeThrow.id && !dice3d.hasSeen(st.activeThrow.id)) {
      const age = serverNow() - (st.activeThrow.ts || 0);
      if (age < 8000) {
        dice3d.playThrow(st.activeThrow, {
          title: `🎲 ${st.activeThrow.rollerName || "Joueur"} lance les dés...`
        });
      }
    }
    if (ctx.isHost() && st.activeThrow && st.turnStep === "roll") {
      staleThrowTimer = setTimeout(() => {
        if (latestState?.activeThrow?.id === st.activeThrow.id) {
          applyRollOutcome(latestState.activeThrow, true);
        }
      }, 6500);
    }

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
      lastRenderedTurnPid = null;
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
