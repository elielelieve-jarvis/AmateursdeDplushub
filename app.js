import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  update,
  remove,
  onValue,
  onDisconnect
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// Configuration Firebase
const firebaseConfig = {
  apiKey: "AIzaSyCXzGLBHbUcDlThNsRNqA4mh6qV_QN7Zag",
  authDomain: "amateurs-de-dplushub.firebaseapp.com",
  databaseURL: "https://amateurs-de-dplushub-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "amateurs-de-dplushub",
  storageBucket: "amateurs-de-dplushub.firebasestorage.app",
  messagingSenderId: "583872190273",
  appId: "1:583872190273:web:dd69041e77751ec204b3c0"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// --- CATALOGUE DES CARTOUCHES ---
const GAMES_CATALOG = [
  {
    id: "zombies",
    title: "Zombies 3D",
    icon: "🧟",
    desc: "Survie coop 3D, 3 cartes à débloquer, 33 armes en boîte mystère, atouts & records All-Time.",
    ready: true
  },
  {
    id: "bowroyale",
    title: "Bow Royale 3D",
    icon: "🏹",
    desc: "FPS 3D en forêt à l'arc : Match à mort, Équipes, Chasse PvE & tags libres.",
    ready: true
  },
  {
    id: "imposteur",
    title: "L'Imposteur",
    icon: "🕵️",
    desc: "Civils, Imposteurs & Mr. White. Indices tour par tour + packs Sheets.",
    ready: true
  },
  {
    id: "pictionary",
    title: "Pictionary Live",
    icon: "🎨",
    desc: "Gartic Phone maison avec zoom tactile, pot de peinture et idées aléatoires Sheets.",
    ready: true
  },
  {
    id: "reflex",
    title: "Test Réflexe",
    icon: "⚡",
    desc: "Clique dès le flash néon. Le plus rapide rafle la mise.",
    ready: true
  }
];

// --- PANOPLIE BRAINROT / CRINGE ---
const MASCOT_PARTS = {
  skin: [
    { name: "Humain", fill: "#f6c9a0", shade: "#dc9d6b" },
    { name: "Coup de soleil", fill: "#ff6b6b", shade: "#c92a2a" },
    { name: "Shrek Toxic", fill: "#84cc16", shade: "#4d7c0f" },
    { name: "Marron Caca", fill: "#854d0e", shade: "#573207" },
    { name: "Cadavre", fill: "#cbd5e1", shade: "#64748b" },
    { name: "Jaunisse", fill: "#facc15", shade: "#ca8a04" },
    { name: "Glacier", fill: "#38bdf8", shade: "#0284c7" },
    { name: "Néon", fill: "#c084fc", shade: "#7e22ce" }
  ],
  hair: [
    { name: "Chauve Brillant" },
    { name: "Calvitie Stade 4" },
    { name: "Étron sur le crâne" },
    { name: "Coupe Brocoli" },
    { name: "Cône de chantier" },
    { name: "Casquette A+" },
    { name: "Bonnet Trail" },
    { name: "Crête Punk" },
    { name: "Antenne Alien" },
    { name: "Coupe Bol" }
  ],
  eyes: [
    { name: "Louche à mort" },
    { name: "Cyclope Géant" },
    { name: "Yeux Explosés" },
    { name: "Zéro QI" },
    { name: "3 Yeux" },
    { name: "Chiale sa race" },
    { name: "Lunettes Trail" },
    { name: "Visière Cyber" },
    { name: "Vénère" },
    { name: "Censuré" }
  ],
  mouth: [
    { name: "Cul à la bouche" },
    { name: "Bave Dégueu" },
    { name: "Dents Pourries" },
    { name: "Langue Géante" },
    { name: "Vomi Arc-en-ciel" },
    { name: "Lèvres Botox" },
    { name: "Sourire Sigma" },
    { name: "Moustache Louche" },
    { name: "Barbe d'Ermite" },
    { name: "Choc Total" }
  ]
};

// --- ÉTAT LOCAL ---
let myId = "p_" + Math.random().toString(36).slice(2, 10);
let myPseudo = localStorage.getItem("dplus_pseudo") || "";
let myColor = localStorage.getItem("dplus_color") || "#fb5607";
let myAvatar = "";
let roomCode = localStorage.getItem("dplus_room") || "DPLUS";

let avatarMode = "mascot";
let mascotState = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem("dplus_mascot"));
    if (saved &&
