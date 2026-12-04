// =========================================================
// MURDER 3D — HORREUR ASYMÉTRIQUE (MANOIR MAUDIT & STATION FANTÔME)
// =========================================================
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

const PLAYER_RADIUS = 0.44;
const PLAYER_HEIGHT = 1.76;
const EYE_STAND = 1.54;
const EYE_CROUCH = 1.02;
const GRAVITY = 28;
const JUMP_VEL = 7.6;

const CLUES_FOR_GUN = 5;
const KNIFE_RANGE = 2.65;
const KNIFE_SLASH_CD = 1100;
const KNIFE_THROW_CD = 6500;
const GUN_RELOAD_MS = 2200;
const BLACKOUT_DUR_MS = 8000;
const BLACKOUT_CD_MS = 28000;

const ANON_ALIASES = [
  { name: "Suspect Cramoisi", color: "#ef4444" },
  { name: "Suspect Azur",     color: "#38bdf8" },
  { name: "Suspect Émeraude", color: "#22c55e" },
  { name: "Suspect Ambre",    color: "#f59e0b" },
  { name: "Suspect Violet",   color: "#a855f7" },
  { name: "Suspect Corail",   color: "#fb7185" },
  { name: "Suspect Cyan",     color: "#06b6d4" },
  { name: "Suspect Ivoire",   color: "#e2e8f0" },
  { name: "Suspect Citron",   color: "#a3e635" },
  { name: "Suspect Indigo",   color: "#818cf8" }
];

const BOT_NAMES = ["Bot_Edgar", "Bot_Gérard", "Bot_Chantal", "Bot_Kévin", "Bot_Mireille", "Bot_Didier"];
const BOT_COLORS = ["#38bdf8", "#f472b6", "#a3e635", "#fb923c", "#c084fc", "#2dd4bf"];

const MAPS_META = {
  manor: {
    id: "manor",
    icon: "🏚️",
    name: "Manoir Maudit",
    desc: "Grand hall, bibliothèque, salle à manger, cuisine & couloirs sombres à la bougie.",
    bounds: { minX: -21.2, maxX: 21.2, minZ: -15.2, maxZ: 15.2 },
    sky: 0x05060c,
    fogCol: 0x070912,
    fogNear: 5,
    fogFar: 28,
    ambientCol: 0x3b4468,
    ambientInt: 0.42
  },
  subway: {
    id: "subway",
    icon: "🚇",
    name: "Station Fantôme",
    desc: "Quai de métro abandonné, rame traversable, guichets & néons grésillants.",
    bounds: { minX: -22.2, maxX: 22.2, minZ: -13.2, maxZ: 13.2 },
    sky: 0x03080e,
    fogCol: 0x050e16,
    fogNear: 5,
    fogFar: 30,
    ambientCol: 0x2d5466,
    ambientInt: 0.44
  }
};

// --- TEXTURES PROCÉDURALES CANVAS (BOIS, DAMIER, CARRELAGE) ---
function makePatternTexture(type) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");

  if (type === "checker") {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? "#2a2d3a" : "#151722";
        g.fillRect(x * 64, y * 64, 64, 64);
      }
    }
  } else if (type === "wood") {
    g.fillStyle = "#3b2316";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = y % 64 === 0 ? "#472b1c" : "#341e12";
      g.fillRect(0, y, 256, 30);
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(0, y + 30, 256, 2);
    }
  } else if (type === "wallpaper") {
    g.fillStyle = "#241928";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#2f2136";
    for (let x = 0; x < 256; x += 24) g.fillRect(x, 0, 10, 256);
    g.fillStyle = "#19111d";
    g.fillRect(0, 210, 256, 46);
  } else if (type === "tile") {
    g.fillStyle = "#1d2a34";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#0e1720";
    g.lineWidth = 3;
    for (let i = 0; i <= 256; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
  } else {
    g.fillStyle = "#242b33";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
      g.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.06)";
      g.fillRect(Math.random() * 256, Math.random() * 256, 6, 6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- CONSTRUCTION DES 2 MAPS 3D + COLLIDERS + GRAPH BOTS ---
function buildMurderMap(scene, mapId) {
  const colliders = [];
  const worldMeshes = [];
  const roomLights = [];
  const flickeringLights = [];

  function addBox(x, y, z, w, h, d, mat, solid = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    if (solid) {
      worldMeshes.push(mesh);
      colliders.push({
        minX: x - w / 2, maxX: x + w / 2,
        minY: y - h / 2, maxY: y + h / 2,
        minZ: z - d / 2, maxZ: z + d / 2
      });
    }
    return mesh;
  }

  // Mur avec une ouverture de porte propre
  function addWallX(z, x1, x2, h, mat, doorCenter = null, doorW = 3.2) {
    const thick = 0.5;
    if (doorCenter === null) {
      addBox((x1 + x2) / 2, h / 2, z, x2 - x1, h, thick, mat, true);
      return;
    }
    const d1 = doorCenter - doorW / 2;
    const d2 = doorCenter + doorW / 2;
    if (d1 > x1 + 0.1) addBox((x1 + d1) / 2, h / 2, z, d1 - x1, h, thick, mat, true);
    if (x2 > d2 + 0.1) addBox((d2 + x2) / 2, h / 2, z, x2 - d2, h, thick, mat, true);
    addBox(doorCenter, h - 0.55, z, doorW, 1.1, thick, mat, true);
  }

  function addWallZ(x, z1, z2, h, mat, doorCenter = null, doorW = 3.2) {
    const thick = 0.5;
    if (doorCenter === null) {
      addBox(x, h / 2, (z1 + z2) / 2, thick, h, z2 - z1, mat, true);
      return;
    }
    const d1 = doorCenter - doorW / 2;
    const d2 = doorCenter + doorW / 2;
    if (d1 > z1 + 0.1) addBox(x, h / 2, (z1 + d1) / 2, thick, h, d1 - z1, mat, true);
    if (z2 > d2 + 0.1) addBox(x, h / 2, (d2 + z2) / 2, thick, h, z2 - d2, mat, true);
    addBox(x, h - 0.55, doorCenter, thick, 1.1, doorW, mat, true);
  }

  function addLamp(x, y, z, color, intensity, dist, flicker = false) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color })
    );
    bulb.position.set(x, y, z);
    scene.add(bulb);
    const pt = new THREE.PointLight(color, intensity, dist, 1.6);
    pt.position.set(x, y - 0.25, z);
    scene.add(pt);
    const entry = { light: pt, bulb, baseInt: intensity, baseCol: color, flicker };
    roomLights.push(entry);
    if (flicker) flickeringLights.push(entry);
    return entry;
  }

  const spawns = [];
  const clueSpots = [];
  const waypoints = [];

  if (mapId === "subway") {
    // === MAP 2 : STATION FANTÔME ===
    const H = 4.6;
    const floorTex = makePatternTexture("concrete");
    floorTex.repeat.set(14, 10);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 28),
      new THREE.MeshLambertMaterial({ map: floorTex })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ceilMat = new THREE.MeshLambertMaterial({ color: 0x101822 });
    addBox(0, H, 0, 46, 0.4, 28, ceilMat, false);

    const tileTex = makePatternTexture("tile");
    tileTex.repeat.set(10, 2);
    const wallMat = new THREE.MeshLambertMaterial({ map: tileTex });
    const darkMetal = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const trainMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const yellowLine = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const seatMat = new THREE.MeshLambertMaterial({ color: 0x991b1b });

    // Enceinte extérieure (46x28)
    addWallX(-14, -23, 23, H, wallMat);
    addWallX(14, -23, 23, H, wallMat);
    addWallZ(-23, -14, 14, H, wallMat);
    addWallZ(23, -14, 14, H, wallMat);

    // Couloir nord (guichets / maintenance) avec 3 ouvertures
    addWallX(-7.5, -23, -8, H, wallMat, -15.5, 3.4);
    addWallX(-7.5, -8, 8, H, wallMat, 0, 3.8);
    addWallX(-7.5, 8, 23, H, wallMat, 15.5, 3.4);
    addWallZ(-8, -14, -7.5, H, wallMat, -10.8, 2.8);
    addWallZ(8, -14, -7.5, H, wallMat, -10.8, 2.8);

    // Couloir sud (local technique / vestiaires)
    addWallX(7.5, -23, -8, H, wallMat, -15.5, 3.4);
    addWallX(7.5, -8, 8, H, wallMat, 0, 3.8);
    addWallX(7.5, 8, 23, H, wallMat, 15.5, 3.4);
    addWallZ(-8, 7.5, 14, H, wallMat, 10.8, 2.8);
    addWallZ(8, 7.5, 14, H, wallMat, 10.8, 2.8);

    // Bandes jaunes de sécurité sur le quai
    addBox(0, 0.02, -3.1, 40, 0.03, 0.22, yellowLine, false);
    addBox(0, 0.02, 3.1, 40, 0.03, 0.22, yellowLine, false);

    // Rame de métro centrale traversable (3 portes de chaque côté !)
    const tZ = 2.0;
    addBox(0, 2.95, 0, 24, 0.28, 4.2, trainMat, false); // Toit de la rame
    addWallZ(-12, -tZ, tZ, 2.85, trainMat, 0, 2.2); // Bout gauche ouvert
    addWallZ(12, -tZ, tZ, 2.85, trainMat, 0, 2.2);  // Bout droit ouvert
    // Côtés de la rame découpés en segments (3 portes ouvertes à x = -7, 0, +7)
    for (const sideZ of [-tZ, tZ]) {
      addBox(-10.2, 1.4, sideZ, 3.2, 2.8, 0.35, trainMat, true);
      addBox(-3.5, 1.4, sideZ, 3.6, 2.8, 0.35, trainMat, true);
      addBox(3.5, 1.4, sideZ, 3.6, 2.8, 0.35, trainMat, true);
      addBox(10.2, 1.4, sideZ, 3.2, 2.8, 0.35, trainMat, true);
    }

    // Piliers de quai & bancs
    for (const px of [-16, -6, 6, 16]) {
      addBox(px, H / 2, -5.2, 0.85, H, 0.85, darkMetal, true);
      addBox(px, H / 2, 5.2, 0.85, H, 0.85, darkMetal, true);
    }
    addBox(0, 0.55, -10.8, 4.2, 1.1, 1.2, darkMetal, true); // Guichet central
    addBox(-16, 0.5, 11.2, 3.2, 0.9, 1.0, seatMat, true);
    addBox(16, 0.5, -11.2, 3.2, 0.9, 1.0, seatMat, true);

    // Néons froids (certains grésillent)
    addLamp(0, 2.7, 0, 0x38bdf8, 1.6, 15, true);
    addLamp(-8, 2.7, 0, 0x7dd3fc, 1.4, 14, false);
    addLamp(8, 2.7, 0, 0x7dd3fc, 1.4, 14, true);
    addLamp(-15.5, 4.0, -4.8, 0x94a3b8, 1.5, 16, false);
    addLamp(15.5, 4.0, 4.8, 0x94a3b8, 1.5, 16, true);
    addLamp(0, 4.0, -10.8, 0x38bdf8, 1.4, 15, false);
    addLamp(0, 4.0, 10.8, 0x22c55e, 1.2, 15, true);
    addLamp(-15.5, 4.0, -10.8, 0xf59e0b, 1.2, 14, false);
    addLamp(15.5, 4.0, 10.8, 0xef4444, 1.1, 14, true);

    spawns.push(
      { x: -18, z: -10.5 }, { x: 0, z: -12.2 }, { x: 18, z: -10.5 },
      { x: -18, z: 10.5 },  { x: 0, z: 10.8 },  { x: 18, z: 10.5 },
      { x: -18, z: 0 },     { x: 18, z: 0 },    { x: -8, z: 4.5 }, { x: 8, z: -4.5 }
    );

    clueSpots.push(
      { x: -19, z: -11.5 }, { x: -3, z: -12.3 }, { x: 19, z: -11.5 },
      { x: -19, z: 11.5 },  { x: 3, z: 12.0 },   { x: 19, z: 11.5 },
      { x: -7, z: 0 },      { x: 7, z: 0 },      { x: 0, z: 0 },
      { x: -19, z: 3.5 },   { x: 19, z: -3.5 },  { x: -11, z: -5.2 },
      { x: 11, z: 5.2 },    { x: -12, z: 11.0 }, { x: 12, z: -11.0 }
    );

    const wDef = [
      ["nw", -15.5, -10.8, ["nc", "qn_w"]],
      ["nc", 0, -10.8, ["nw", "ne", "qn_c"]],
      ["ne", 15.5, -10.8, ["nc", "qn_e"]],
      ["qn_w", -15.5, -4.6, ["nw", "w_end", "qn_c"]],
      ["qn_c", 0, -4.6, ["nc", "qn_w", "qn_e", "tr_c"]],
      ["qn_e", 15.5, -4.6, ["ne", "e_end", "qn_c"]],
      ["w_end", -17.5, 0, ["qn_w", "qs_w", "tr_w"]],
      ["tr_w", -7, 0, ["w_end", "tr_c", "qn_w", "qs_w"]],
      ["tr_c", 0, 0, ["tr_w", "tr_e", "qn_c", "qs_c"]],
      ["tr_e", 7, 0, ["tr_c", "e_end", "qn_e", "qs_e"]],
      ["e_end", 17.5, 0, ["qn_e", "qs_e", "tr_e"]],
      ["qs_w", -15.5, 4.6, ["sw", "w_end", "qs_c"]],
      ["qs_c", 0, 4.6, ["sc", "qs_w", "qs_e", "tr_c"]],
      ["qs_e", 15.5, 4.6, ["se", "e_end", "qs_c"]],
      ["sw", -15.5, 10.8, ["sc", "qs_w"]],
      ["sc", 0, 10.8, ["sw", "se", "qs_c"]],
      ["se", 15.5, 10.8, ["sc", "qs_e"]]
    ];
    wDef.forEach(([id, x, z, links]) => waypoints.push({ id, x, z, links }));
  } else {
    // === MAP 1 : MANOIR MAUDIT ===
    const H = 4.6;
    const checkerTex = makePatternTexture("checker");
    checkerTex.repeat.set(12, 9);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 32),
      new THREE.MeshLambertMaterial({ map: checkerTex })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Tapis rouge royal dans le Grand Hall
    const carpetMat = new THREE.MeshLambertMaterial({ color: 0x5c111d });
    addBox(0, 0.02, 0, 5.2, 0.03, 18, carpetMat, false);
    addBox(0, 0.02, 0, 14, 0.03, 4.2, carpetMat, false);

    // Plafond & poutres en bois sombre
    const ceilMat = new THREE.MeshLambertMaterial({ color: 0x16111b });
    addBox(0, H, 0, 44, 0.4, 32, ceilMat, false);
    const woodTex = makePatternTexture("wood");
    const woodMat = new THREE.MeshLambertMaterial({ map: woodTex });
    for (let bx = -16; bx <= 16; bx += 8) {
      addBox(bx, H - 0.3, 0, 0.45, 0.4, 32, woodMat, false);
    }

    const wpTex = makePatternTexture("wallpaper");
    wpTex.repeat.set(8, 2);
    const wallMat = new THREE.MeshLambertMaterial({ map: wpTex });
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x2c303a });
    const bookMat = new THREE.MeshLambertMaterial({ color: 0x4e2716 });

    // Murs extérieurs (44x32 : x -22..22, z -16..16)
    addWallX(-16, -22, 22, H, wallMat);
    addWallX(16, -22, 22, H, wallMat);
    addWallZ(-22, -16, 16, H, wallMat);
    addWallZ(22, -16, 16, H, wallMat);

    // Cloisonnement en 6 grandes pièces interconnectées en boucle (zéro cul-de-sac)
    // Aile Ouest (x = -8) : Bibliothèque (Nord-Ouest) & Salle à Manger (Sud-Ouest)
    addWallZ(-8, -16, 0, H, wallMat, -8, 3.4);
    addWallZ(-8, 0, 16, H, wallMat, 8, 3.4);
    addWallX(0, -22, -8, H, wallMat, -15, 3.4);

    // Aile Est (x = +8) : Cuisine (Nord-Est) & Salon / Bureau (Sud-Est)
    addWallZ(8, -16, 0, H, wallMat, -8, 3.4);
    addWallZ(8, 0, 16, H, wallMat, 8, 3.4);
    addWallX(0, 8, 22, H, wallMat, 15, 3.4);

    // Mobilier & cachettes de chaque pièce
    // 1. Grand Hall central : 4 colonnes + table centrale fleurie
    for (const [px, pz] of [[-4.8, -6.5], [4.8, -6.5], [-4.8, 6.5], [4.8, 6.5]]) {
      addBox(px, H / 2, pz, 0.9, H, 0.9, stoneMat, true);
    }
    addBox(0, 0.65, 0, 2.4, 1.3, 2.4, woodMat, true);
    // Cheminée nord du Grand Hall
    addBox(0, 1.5, -15.1, 4.2, 3.0, 1.2, stoneMat, true);
    addLamp(0, 0.7, -14.2, 0xff6b00, 1.8, 12, true);

    // 2. Bibliothèque (Nord-Ouest) : rayonnages pour se cacher / feinter
    addBox(-15, 1.5, -10.5, 6.0, 3.0, 0.9, bookMat, true);
    addBox(-15, 1.5, -5.2, 6.0, 3.0, 0.9, bookMat, true);

    // 3. Salle à Manger (Sud-Ouest) : grande table de banquet
    addBox(-15, 0.6, 8.2, 7.6, 1.2, 2.6, woodMat, true);

    // 4. Cuisine (Nord-Est) : îlot central
    addBox(15, 0.6, -8.2, 5.2, 1.2, 2.4, stoneMat, true);

    // 5. Salon / Bureau (Sud-Est) : canapés + bureau d'angle
    addBox(15, 0.6, 8.5, 4.6, 1.2, 1.6, carpetMat, true);
    addBox(18.5, 0.6, 13.0, 3.2, 1.2, 1.4, woodMat, true);

    // Lustres & appliques chaudes (s'éteignent pendant le Blackout !)
    addLamp(0, 3.8, 0, 0xffb703, 1.8, 18, false);
    addLamp(0, 3.7, 10, 0xf59e0b, 1.3, 14, true);
    addLamp(-15, 3.7, -8, 0xf59e0b, 1.4, 16, true);
    addLamp(-15, 3.7, 8, 0xfb923c, 1.5, 16, false);
    addLamp(15, 3.7, -8, 0x93c5fd, 1.4, 16, false);
    addLamp(15, 3.7, 8, 0xf59e0b, 1.4, 16, true);

    spawns.push(
      { x: 0, z: -10.5 },  { x: 0, z: 11.5 },
      { x: -19, z: -13 },  { x: -11, z: -13 },
      { x: -19, z: 13 },   { x: -11, z: 3 },
      { x: 19, z: -13 },   { x: 11, z: -3 },
      { x: 19, z: 13 },    { x: 11, z: 13 }
    );

    clueSpots.push(
      { x: -19.5, z: -13.5 }, { x: -15, z: -7.8 },  { x: -10.5, z: -13.5 },
      { x: -19.5, z: 13.5 },  { x: -19.5, z: 3.5 }, { x: -11, z: 13.5 },
      { x: 19.5, z: -13.5 },  { x: 15, z: -13.5 },  { x: 19.5, z: -3.5 },
      { x: 19.5, z: 4.0 },    { x: 11, z: 13.5 },   { x: 14.5, z: 13.8 },
      { x: 0, z: -12.0 },     { x: 0, z: 13.5 },    { x: -5.5, z: 0 }, { x: 5.5, z: 0 }
    );

    const wDef = [
      ["hall_n", 0, -8, ["hall_c", "hall_w_door", "hall_e_door"]],
      ["hall_c", 0, 0, ["hall_n", "hall_s"]],
      ["hall_s", 0, 8, ["hall_c", "hall_sw_door", "hall_se_door"]],
      ["hall_w_door", -8, -8, ["hall_n", "lib_e"]],
      ["lib_e", -10.5, -8, ["hall_w_door", "lib_n", "lib_s"]],
      ["lib_n", -15, -13.5, ["lib_e", "lib_w"]],
      ["lib_w", -19.5, -8, ["lib_n", "lib_s"]],
      ["lib_s", -15, -2.5, ["lib_e", "lib_w", "w_mid_door"]],
      ["w_mid_door", -15, 0, ["lib_s", "din_n"]],
      ["din_n", -15, 3.2, ["w_mid_door", "din_e", "din_w"]],
      ["din_w", -19.8, 8.2, ["din_n", "din_s"]],
      ["din_s", -15, 13.2, ["din_w", "din_e"]],
      ["din_e", -10.2, 8, ["din_n", "din_s", "hall_sw_door"]],
      ["hall_sw_door", -8, 8, ["din_e", "hall_s"]],
      ["hall_e_door", 8, -8, ["hall_n", "kit_w"]],
      ["kit_w", 10.5, -8, ["hall_e_door", "kit_n", "kit_s"]],
      ["kit_n", 15, -13.2, ["kit_w", "kit_e"]],
      ["kit_e", 19.5, -8, ["kit_n", "kit_s"]],
      ["kit_s", 15, -2.8, ["kit_w", "kit_e", "e_mid_door"]],
      ["e_mid_door", 15, 0, ["kit_s", "lou_n"]],
      ["lou_n", 15, 3.2, ["e_mid_door", "lou_w", "lou_e"]],
      ["lou_e", 19.5, 8.2, ["lou_n", "lou_s"]],
      ["lou_s", 14.5, 13.2, ["lou_e", "lou_w"]],
      ["lou_w", 10.5, 8, ["lou_n", "lou_s", "hall_se_door"]],
      ["hall_se_door", 8, 8, ["lou_w", "hall_s"]]
    ];
    wDef.forEach(([id, x, z, links]) => waypoints.push({ id, x, z, links }));
  }

  return { colliders, worldMeshes, roomLights, flickeringLights, spawns, clueSpots, waypoints };
}

// --- SPRITES & AVATARS 3D ---
function createNameSprite(text, color) {
  const c = document.createElement("canvas");
  c.width = 280; c.height = 58;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(8, 11, 22, 0.86)";
  g.beginPath(); g.roundRect(8, 8, 264, 42, 10); g.fill();
  g.strokeStyle = color || "#00d4ff"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#f8fafc"; g.font = "900 19px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text.slice(0, 18), 140, 29);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(2.1, 0.44, 1);
  return sp;
}

function createFaceTexture(avatarUrl, name, color, anonMode) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = color || "#334155";
  g.fillRect(0, 0, 128, 128);
  if (anonMode) {
    g.fillStyle = "#090b14";
    g.fillRect(22, 38, 32, 22);
    g.fillRect(74, 38, 32, 22);
    g.fillStyle = "#ffffff";
    g.fillRect(32, 46, 10, 10);
    g.fillRect(84, 46, 10, 10);
    g.fillStyle = "#090b14";
    g.fillRect(42, 86, 44, 8);
  } else {
    g.fillStyle = "#ffffff";
    g.font = "900 50px sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText((name || "?").slice(0, 2).toUpperCase(), 64, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (!anonMode && avatarUrl && avatarUrl.startsWith("data:image/png;base64,")) {
    const img = new Image();
    img.onload = () => { g.clearRect(0, 0, 128, 128); g.drawImage(img, 0, 0, 128, 128); tex.needsUpdate = true; };
    img.src = avatarUrl;
  }
  return tex;
}

function createSuspectMesh(info, anonMode) {
  const dispName = anonMode ? info.alias : info.name;
  const dispCol = anonMode ? info.aliasColor : info.color;

  const g = new THREE.Group();
  const coatMat = new THREE.MeshLambertMaterial({ color: dispCol || "#38bdf8" });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), darkMat);
  legL.position.set(-0.14, 0.34, 0);
  const legR = legL.clone(); legR.position.x = 0.14;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.32), coatMat);
  torso.position.set(0, 1.04, 0);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.18), coatMat);
  armL.position.set(-0.38, 1.04, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.18), coatMat);
  armR.position.set(0.38, 1.04, 0);

  // Armes tenues en main droite (visibles par les autres quand dégainées !)
  const heldKnife = new THREE.Group();
  const kBlade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.48), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  kBlade.position.set(0, -0.22, -0.32);
  const kHandle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.16), new THREE.MeshLambertMaterial({ color: 0x111111 }));
  kHandle.position.set(0, -0.22, -0.05);
  heldKnife.add(kBlade, kHandle);
  heldKnife.visible = false;
  armR.add(heldKnife);

  const heldGun = new THREE.Group();
  const gBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.42), new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));
  gBarrel.position.set(0, -0.2, -0.3);
  const gGrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.1), new THREE.MeshLambertMaterial({ color: 0x78350f }));
  gGrip.position.set(0, -0.3, -0.1);
  heldGun.add(gBarrel, gGrip);
  heldGun.visible = false;
  armR.add(heldGun);

  // Petit point lumineux de lampe torche sur la main gauche
  const torchDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  torchDot.position.set(0, -0.22, -0.24);
  armL.add(torchDot);

  const faceTex = createFaceTexture(info.avatar, dispName, dispCol, anonMode);
  const headSide = new THREE.MeshLambertMaterial({ color: dispCol || "#334155" });
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.48, 0.48),
    [headSide, headSide, headSide, headSide, headSide, new THREE.MeshBasicMaterial({ map: faceTex })]
  );
  head.position.set(0, 1.62, 0);

  // Halo rouge thermique visible uniquement par le Tueur pendant un Blackout
  const thermalGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.72, 0.44),
    new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true, transparent: true, opacity: 0.75 })
  );
  thermalGlow.position.set(0, 0.92, 0);
  thermalGlow.visible = false;

  const tag = createNameSprite(dispName, dispCol);
  tag.position.set(0, 2.24, 0);

  g.add(legL, legR, torso, armL, armR, head, thermalGlow, tag);
  g.userData = {
    legL, legR, armL, armR, heldKnife, heldGun, torchDot, thermalGlow, tag,
    targetPos: new THREE.Vector3(),
    targetYaw: 0,
    phase: Math.random() * 6,
    weaponDrawn: "none",
    flashlightOn: true
  };
  return g;
}

function createCorpseMesh(info, anonMode) {
  const dispCol = anonMode ? info.aliasColor : info.color;
  const g = new THREE.Group();
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 16),
    new THREE.MeshBasicMaterial({ color: 0x7f1d1d, transparent: true, opacity: 0.88 })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.03;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.28, 1.25),
    new THREE.MeshLambertMaterial({ color: dispCol || "#64748b" })
  );
  body.position.set(0, 0.16, 0);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.34, 0.38),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  head.position.set(0.08, 0.2, -0.75);

  const tag = createNameSprite("💀 CADAVRE — [E]", "#ef4444");
  tag.position.set(0, 1.05, 0);
  g.add(pool, body, head, tag);
  g.userData = { tag };
  return g;
}

// --- RIG PREMIÈRE PERSONNE (LAMPE, COUTEAU, REVOLVER) ---
function createFirstPersonRig() {
  const rig = new THREE.Group();

  // Lampe torche main gauche
  const torch = new THREE.Group();
  const tBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.24, 10), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
  tBody.rotation.x = Math.PI / 2;
  const tLens = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  tLens.rotation.x = Math.PI / 2;
  tLens.position.z = -0.12;
  torch.add(tBody, tLens);
  torch.position.set(-0.32, -0.24, -0.46);
  rig.add(torch);

  // Couteau main droite
  const knife = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.14), new THREE.MeshLambertMaterial({ color: 0x18181b }));
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.025), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
  guard.position.z = -0.08;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.055, 0.32), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.2 }));
  blade.position.z = -0.25;
  const bloodTip = new THREE.Mesh(new THREE.BoxGeometry(0.027, 0.056, 0.09), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
  bloodTip.position.z = -0.36;
  knife.add(handle, guard, blade, bloodTip);
  knife.position.set(0.32, -0.24, -0.45);
  knife.visible = false;
  rig.add(knife);

  // Revolver main droite
  const gun = new THREE.Group();
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.075), new THREE.MeshLambertMaterial({ color: 0x78350f }));
  grip.position.set(0, -0.07, 0.05);
  grip.rotation.x = 0.28;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.075, 0.18), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 }));
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.2 }));
  cyl.rotation.x = Math.PI / 2;
  cyl.position.set(0, 0.015, -0.02);
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 }));
  barrel.position.set(0, 0.03, -0.22);
  const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  flash.position.set(0, 0.03, -0.4);
  flash.visible = false;
  gun.add(grip, frame, cyl, barrel, flash);
  gun.position.set(0.3, -0.24, -0.48);
  gun.visible = false;
  rig.add(gun);

  rig.userData = {
    torch, tLens, knife, gun, flash,
    update(weaponType, flashlightOn, swingProg, recoil, relProg, bob) {
      torch.visible = true;
      tLens.material.color.setHex(flashlightOn ? 0xfef08a : 0x1e293b);
      torch.position.y = -0.24 + bob * 0.7;

      knife.visible = weaponType === "knife";
      gun.visible = weaponType === "gun";

      if (knife.visible) {
        const s = Math.sin(swingProg * Math.PI);
        knife.position.set(0.32 - s * 0.32, -0.24 + bob - s * 0.06, -0.45 - s * 0.22);
        knife.rotation.set(-s * 0.85, s * 1.15, s * 0.5);
      }
      if (gun.visible) {
        const relDip = relProg > 0 ? Math.sin(relProg * Math.PI) * 0.25 : 0;
        gun.position.set(0.3, -0.24 + bob - relDip, -0.48 + recoil * 0.14);
        gun.rotation.set(recoil * 0.42 - relDip * 1.4, 0, relDip * 0.5);
      }
    }
  };
  return rig;
}

// --- AUDIO HORREUR / THRILLER (WEB AUDIO) ---
function createMurderAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const noiseBurst = (dur, freq, q = 1, vol = 0.25) => {
    const a = ensure(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    const src = a.createBufferSource();
    src.buffer = buf;
    const flt = a.createBiquadFilter();
    flt.type = "bandpass"; flt.frequency.value = freq; flt.Q.value = q;
    const g = a.createGain();
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    src.connect(flt); flt.connect(g); g.connect(a.destination);
    src.start();
  };
  return {
    heartbeat(intensity = 0.5) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const vol = 0.08 + intensity * 0.22;
      [0, 0.18].forEach((dt, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(i === 0 ? 64 : 52, now + dt);
        o.frequency.exponentialRampToValueAtTime(32, now + dt + 0.14);
        g.gain.setValueAtTime(vol, now + dt);
        g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.15);
        o.connect(g); g.connect(a.destination);
        o.start(now + dt); o.stop(now + dt + 0.16);
      });
    },
    gunshot() {
      noiseBurst(0.32, 950, 0.6, 0.5);
      const a = ensure(); if (!a) return;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(180, a.currentTime);
      o.frequency.exponentialRampToValueAtTime(38, a.currentTime + 0.22);
      g.gain.setValueAtTime(0.35, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.24);
      o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.25);
    },
    slash() { noiseBurst(0.14, 2400, 1.8, 0.32); },
    killSting() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      [220, 233, 440].forEach((f) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(f, now);
        o.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.45);
        g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + 0.52);
      });
    },
    blackout() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(320, now);
      o.frequency.exponentialRampToValueAtTime(28, now + 0.9);
      g.gain.setValueAtTime(0.28, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + 0.96);
    },
    clue() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      [660, 990].forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(f, now + i * 0.08);
        g.gain.setValueAtTime(0.18, now + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);
        o.connect(g); g.connect(a.destination); o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.24);
      });
    },
    click() { noiseBurst(0.05, 1600, 2.5, 0.14); },
    intro() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(110, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 1.2);
      g.gain.setValueAtTime(0.32, now); g.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + 1.35);
    }
  };
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let engine = null;

  // Config lobby par défaut
  let cfgMap = "manor";
  let cfgDuration = 240;
  let cfgAnon = false;
  let cfgBots = null; // null = auto (complète jusqu'à 5 si vous êtes peu nombreux)

  container.innerHTML = `
    <style>
      .mr-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .mr-shell:fullscreen { background: #04050a; padding: 10px 14px; overflow-y: auto; }
      .mr-shell:fullscreen .mr-wrap { height: calc(100vh - 64px); min-height: 0; border-radius: 10px; }
      #mr-root { display: flex; flex-direction: column; gap: 14px; width: 100%; }

      .mr-card { display: flex; flex-direction: column; gap: 14px; }
      .mr-map-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px; }
      .mr-map-btn {
        padding: 13px; border-radius: 12px; text-align: left;
        background: rgba(10, 14, 26, 0.92); border: 1.5px solid rgba(255,255,255,0.14);
        color: #f8fafc; cursor: pointer; transition: 0.14s;
      }
      .mr-map-btn.active { border-color: #ef4444; background: rgba(239, 68, 68, 0.18); box-shadow: 0 0 18px rgba(239, 68, 68, 0.28); }
      .mr-map-btn strong { display: block; font-size: 0.98rem; margin-bottom: 3px; }
      .mr-map-btn small { color: #94a3b8; font-size: 0.78rem; display: block; }

      .mr-opt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
      .mr-opt-card {
        background: rgba(8, 11, 22, 0.92); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px;
      }
      .mr-row { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
      .mr-chip {
        padding: 6px 10px; border-radius: 8px; font-size: 0.78rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .mr-chip.active { border-color: #ef4444; background: rgba(239, 68, 68, 0.22); color: #ffffff; }

      .mr-rules-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 9px; }
      .mr-role-box {
        padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.04);
        border-left: 3px solid var(--rc); font-size: 0.8rem; color: #cbd5e1; line-height: 1.35;
      }
      .mr-role-box strong { display: block; color: var(--rc); margin-bottom: 3px; font-size: 0.88rem; }

      .mr-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
      .mr-keys { display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.75rem; color: #cbd5e1; }
      .mr-key { padding: 3px 8px; border-radius: 7px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); }
      .mr-key strong { color: #ffb703; }

      /* FENÊTRE 3D */
      .mr-wrap {
        position: relative; width: 100%; height: 68vh; min-height: 460px;
        border-radius: 16px; overflow: hidden; background: #030408;
        border: 2px solid rgba(239, 68, 68, 0.35); user-select: none;
      }
      .mr-canvas-host { width: 100%; height: 100%; }
      .mr-canvas-host canvas { display: block; width: 100%; height: 100%; }

      /* HUD */
      .mr-hud { position: absolute; inset: 0; pointer-events: none; font-family: 'Segoe UI', system-ui, sans-serif; }
      .mr-heart-vig {
        position: absolute; inset: 0; opacity: 0; transition: opacity 0.2s;
        box-shadow: inset 0 0 130px rgba(220, 38, 38, 0.92);
      }
      .mr-blind-ov {
        position: absolute; inset: 0; background: #020205; opacity: 0; pointer-events: none;
        display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 8px;
        transition: opacity 0.25s; z-index: 4;
      }
      .mr-blind-ov.show { opacity: 0.97; }

      .mr-crosshair {
        position: absolute; top: 50%; left: 50%; width: 10px; height: 10px;
        transform: translate(-50%, -50%); border-radius: 50%;
        border: 2px solid rgba(255,255,255,0.75); box-shadow: 0 0 4px #000;
      }
      .mr-crosshair.armed { border-color: #ef4444; width: 14px; height: 14px; }

      .mr-top-left {
        position: absolute; top: 12px; left: 12px;
        background: rgba(8, 10, 18, 0.86); backdrop-filter: blur(5px);
        border: 1.5px solid var(--role-c, rgba(255,255,255,0.2)); border-radius: 12px;
        padding: 9px 14px; display: flex; flex-direction: column; gap: 3px; min-width: 195px;
      }
      .mr-top-center {
        position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
        background: rgba(8, 10, 18, 0.88); border: 1px solid rgba(255,255,255,0.18);
        border-radius: 99px; padding: 6px 16px; display: flex; gap: 14px; align-items: center;
        font-weight: 900; font-size: 0.92rem;
      }
      .mr-blackout-pill {
        position: absolute; top: 58px; left: 50%; transform: translateX(-50%);
        background: rgba(153, 27, 27, 0.92); color: #fef2f2; border: 1.5px solid #ef4444;
        padding: 5px 14px; border-radius: 99px; font-weight: 900; font-size: 0.85rem;
        display: none; box-shadow: 0 0 22px rgba(239, 68, 68, 0.7);
      }
      .mr-blackout-pill.show { display: block; }

      .mr-toast {
        position: absolute; top: 20%; left: 50%; transform: translateX(-50%);
        background: rgba(8, 11, 22, 0.94); color: #ffb703; border: 1.5px solid #ffb703;
        padding: 8px 18px; border-radius: 99px; font-weight: 900; font-size: 0.95rem;
        opacity: 0; transition: opacity 0.2s; text-align: center;
      }
      .mr-toast.show { opacity: 1; }

      .mr-prompt {
        position: absolute; bottom: 108px; left: 50%; transform: translateX(-50%);
        background: rgba(8, 11, 22, 0.92); color: #f8fafc; border: 1.5px solid #00d4ff;
        padding: 7px 16px; border-radius: 10px; font-weight: 900; font-size: 0.9rem;
        display: none;
      }
      .mr-prompt.show { display: block; }

      .mr-bottom-left {
        position: absolute; bottom: 14px; left: 14px;
        background: rgba(8, 10, 18, 0.86); border: 1px solid rgba(255,255,255,0.16);
        border-radius: 12px; padding: 9px 13px; min-width: 190px; display: flex; flex-direction: column; gap: 6px;
      }
      .mr-stam-bar { width: 100%; height: 7px; background: rgba(255,255,255,0.14); border-radius: 99px; overflow: hidden; }
      .mr-stam-fill { height: 100%; width: 100%; background: #38bdf8; }

      .mr-bottom-right {
        position: absolute; bottom: 14px; right: 14px;
        background: rgba(8, 10, 18, 0.88); border: 1px solid rgba(255,255,255,0.18);
        border-radius: 12px; padding: 9px 14px; min-width: 225px; text-align: right;
        display: flex; flex-direction: column; gap: 5px;
      }
      .mr-ab-pill {
        font-size: 0.78rem; font-weight: 800; padding: 3px 8px; border-radius: 7px;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16);
      }

      /* OVERLAYS INTRO / PAUSE / FIN */
      .mr-overlay {
        position: absolute; inset: 0; background: rgba(4, 6, 12, 0.82); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 18px; z-index: 6;
      }
      .mr-overlay.hidden { display: none; }
      .mr-ov-box {
        background: rgba(12, 16, 28, 0.96); border: 1.5px solid rgba(255,255,255,0.2);
        border-radius: 16px; padding: 22px 24px; max-width: 510px; width: 100%;
        display: flex; flex-direction: column; gap: 12px; text-align: center;
      }
      .mr-hof {
        background: rgba(8, 11, 22, 0.88); border: 1px solid rgba(239, 68, 68, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 7px;
      }
      .mr-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.84rem; padding: 5px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }
    </style>
    <div id="mr-shell" class="mr-shell"><div id="mr-root"></div></div>
  `;

  const shellEl = container.querySelector("#mr-shell");
  const root = container.querySelector("#mr-root");

  function toggleFullscreen() {
    if (!document.fullscreenElement) shellEl.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function destroyEngine() {
    if (engine) { engine.destroy(); engine = null; }
  }

  function effectiveBotCount() {
    const nbHumans = Object.keys(ctx.getPlayers()).length;
    if (cfgBots !== null) return cfgBots;
    return nbHumans < 4 ? Math.max(0, 5 - nbHumans) : 0;
  }

  async function startMatch() {
    if (!ctx.isHost()) return;
    const humans = Object.values(ctx.getPlayers());
    const nbBots = effectiveBotCount();
    const total = humans.length + nbBots;
    if (total < 2) {
      alert("Il faut au moins 2 participants (ajoute au moins 1 Bot IA ou un 2ᵉ joueur) !");
      return;
    }

    const mapCfg = MAPS_META[cfgMap] || MAPS_META.manor;
    // Prépare un scénario temporaire pour récupérer les spawns/indices propres de la map
    const tempScene = new THREE.Scene();
    const builtPreview = buildMurderMap(tempScene, mapCfg.id);
    const spawnPool = shuffle(builtPreview.spawns);
    const cluePool = shuffle(builtPreview.clueSpots);

    const allEntries = humans.map((p) => ({
      id: p.id, name: p.name, color: p.color, avatar: p.avatar || "", isBot: false
    }));
    for (let i = 0; i < nbBots; i++) {
      allEntries.push({
        id: `bot_${i + 1}`,
        name: BOT_NAMES[i % BOT_NAMES.length],
        color: BOT_COLORS[i % BOT_COLORS.length],
        avatar: "",
        isBot: true
      });
    }

    // Attribution des rôles : 1 Tueur + 1 Shérif + Innocents
    // (Si 1 seul humain joue avec des bots, il a 50% de chances d'avoir un rôle spécial pour s'amuser direct !)
    const ids = shuffle(allEntries.map((p) => p.id));
    let killerId = ids[0];
    let sheriffId = ids[1];
    if (humans.length === 1 && Math.random() < 0.65) {
      const meId = humans[0].id;
      if (Math.random() < 0.5) {
        killerId = meId;
        sheriffId = ids.find((id) => id !== meId);
      } else {
        sheriffId = meId;
        killerId = ids.find((id) => id !== meId);
      }
    }

    const aliases = shuffle(ANON_ALIASES);
    const roster = {};
    const playersPos = {};

    allEntries.forEach((p, idx) => {
      const sp = spawnPool[idx % spawnPool.length];
      const al = aliases[idx % aliases.length];
      const role = p.id === killerId ? "murderer" : (p.id === sheriffId ? "sheriff" : "innocent");
      roster[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color,
        avatar: p.avatar,
        alias: al.name,
        aliasColor: al.color,
        isBot: p.isBot,
        role,
        alive: true,
        hasGun: role === "sheriff",
        clues: 0,
        kills: 0,
        spawnX: sp.x,
        spawnZ: sp.z
      };
      playersPos[p.id] = {
        x: sp.x, y: 0, z: sp.z, yaw: Math.random() * Math.PI * 2,
        crouch: false, weaponDrawn: "none", flashlightOn: true, ts: Date.now()
      };
    });

    const clues = {};
    cluePool.slice(0, Math.min(12, cluePool.length)).forEach((pt, idx) => {
      const cid = `cl_${idx}`;
      clues[cid] = { id: cid, x: pt.x, y: 0.55, z: pt.z, taken: false };
    });

    const now = serverNow();
    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      mapId: mapCfg.id,
      anonMode: cfgAnon,
      roundDuration: cfgDuration,
      startedAt: now,
      endsAt: now + cfgDuration * 1000,
      blackoutUntil: 0,
      blackoutCdUntil: 0,
      roster,
      playersPos,
      clues,
      corpses: null,
      droppedGun: null,
      actions: null,
      fxEvents: null,
      winner: null,
      winReason: ""
    });
  }

  // =========================================================
  // MOTEUR 3D MURDER
  // =========================================================
  function startMurderEngine(initialState) {
    destroyEngine();
    const fxAudio = createMurderAudio();
    const mapCfg = MAPS_META[initialState.mapId] || MAPS_META.manor;
    const anonMode = Boolean(initialState.anonMode);
    const myRosterInit = initialState.roster?.[ctx.myId];
    const amInRoster = Boolean(myRosterInit);
    const myRole = myRosterInit?.role || "spectator";

    const roleMeta = myRole === "murderer"
      ? { icon: "🔪", label: "TUEUR", color: "#ef4444", sub: "Élimine tout le monde ! [Clic G] Coup • [Clic D] Lancer • [X] Sabotage Blackout • [A] Cacher le couteau" }
      : (myRole === "sheriff"
          ? { icon: "🔫", label: "SHÉRIF", color: "#38bdf8", sub: "Démasque et abats le Tueur ! Attention : tirer sur un innocent provoque une bavure." }
          : (myRole === "innocent"
              ? { icon: "🔍", label: "INNOCENT", color: "#22c55e", sub: "Survis, collecte 5 indices lumineux pour obtenir un revolver, ou ramasse l'arme du Shérif !" }
              : { icon: "👻", label: "SPECTATEUR", color: "#94a3b8", sub: "Tu observes la partie en caméra libre." }));

    root.innerHTML = `
      <div class="mr-toolbar">
        <div class="mr-keys">
          <span class="mr-key"><strong>ZQSD</strong> Bouger</span>
          <span class="mr-key"><strong>Shift / C</strong> Courir / Accroupi</span>
          <span class="mr-key"><strong>F</strong> Lampe torche</span>
          <span class="mr-key"><strong>A / Molette</strong> Cacher / Dégainer</span>
          <span class="mr-key"><strong>Clic G</strong> Attaquer / Tirer</span>
          ${myRole === "murderer" ? `<span class="mr-key"><strong>Clic D</strong> Lancer couteau</span><span class="mr-key"><strong>X</strong> ⚡ Blackout</span>` : ""}
          <span class="mr-key"><strong>E</strong> Indice / Arme / Cadavre</span>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" id="mr-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
          <button type="button" id="mr-tb-setup" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">⚙️ Lobby</button>
        </div>
      </div>

      <div class="mr-wrap">
        <div id="mr-canvas-host" class="mr-canvas-host"></div>

        <div class="mr-hud">
          <div id="mr-heart-vig" class="mr-heart-vig"></div>
          <div id="mr-blind-ov" class="mr-blind-ov">
            <div style="font-size:2.4rem;">😵‍💫</div>
            <h2 style="color:#ef4444;">BAVURE ! TU AS ABATTU UN INNOCENT</h2>
            <p style="color:#cbd5e1;">Aveuglé temporairement — ton revolver est tombé au sol !</p>
          </div>

          <div id="mr-crosshair" class="mr-crosshair"></div>

          <div class="mr-top-left" style="--role-c:${roleMeta.color};">
            <div style="font-size:1.05rem;font-weight:900;color:${roleMeta.color};">${roleMeta.icon} ${roleMeta.label}</div>
            <div id="mr-identity-sub" style="font-size:0.76rem;color:#cbd5e1;font-weight:700;">
              ${amInRoster && anonMode ? `Identité : ${ctx.esc(myRosterInit.alias)}` : `${mapCfg.icon} ${ctx.esc(mapCfg.name)}`}
            </div>
          </div>

          <div class="mr-top-center">
            <span id="mr-timer" style="color:#ffb703;">⏱️ 4:00</span>
            <span style="color:#475569;">|</span>
            <span id="mr-alive" style="color:#22c55e;">👥 ? en vie</span>
          </div>

          <div id="mr-blackout-pill" class="mr-blackout-pill">⚡ COUPURE DE COURANT !</div>
          <div id="mr-toast" class="mr-toast"></div>
          <div id="mr-prompt" class="mr-prompt"></div>

          <div class="mr-bottom-left">
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;font-weight:800;">
              <span id="mr-torch-lbl">🔦 Lampe : ON</span>
              <span id="mr-clue-lbl">${myRole === "murderer" ? "🔪 Prêt" : "🔍 Indices : 0/5"}</span>
            </div>
            <div class="mr-stam-bar"><div id="mr-stam-fill" class="mr-stam-fill"></div></div>
          </div>

          <div class="mr-bottom-right">
            <div id="mr-weapon-lbl" style="font-weight:900;font-size:0.95rem;">✋ Mains vides (Discret)</div>
            <div id="mr-ability-row" style="display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;"></div>
          </div>
        </div>

        <div id="mr-overlay" class="mr-overlay">
          <div class="mr-ov-box">
            <div style="font-size:2.8rem;">${roleMeta.icon}</div>
            <h2 id="mr-ov-title" style="color:${roleMeta.color};font-size:1.65rem;">TU ES ${roleMeta.label}</h2>
            <p id="mr-ov-sub" style="color:#cbd5e1;font-size:0.88rem;line-height:1.4;">${roleMeta.sub}</p>
            <div id="mr-ov-recap" class="hidden" style="background:rgba(255,255,255,0.05);border-radius:10px;padding:10px;text-align:left;font-size:0.83rem;display:flex;flex-direction:column;gap:4px;"></div>
            <label id="mr-sens-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;color:#f8fafc;font-size:0.84rem;">
              Sensibilité souris :
              <input id="mr-sens" type="range" min="0.5" max="3.0" step="0.1" value="${localStorage.getItem("dplus_fps_sens") || "1.3"}" style="width:160px;padding:0;" />
            </label>
            <button type="button" id="mr-play-btn" class="btn-primary">CLIQUE POUR ENTRER DANS LE NOIR</button>
            <button type="button" id="mr-ov-replay" class="btn-primary hidden">🔄 REJOUER UNE MANCHE</button>
            <button type="button" id="mr-ov-setup" class="btn-ghost hidden">⚙️ Changer de carte / bots</button>
          </div>
        </div>
      </div>
    `;

    const hostEl = root.querySelector("#mr-canvas-host");
    const overlay = root.querySelector("#mr-overlay");
    const ovTitle = root.querySelector("#mr-ov-title");
    const ovSub = root.querySelector("#mr-ov-sub");
    const ovRecap = root.querySelector("#mr-ov-recap");
    const sensRow = root.querySelector("#mr-sens-row");
    const sensSlider = root.querySelector("#mr-sens");
    const playBtn = root.querySelector("#mr-play-btn");
    const ovReplay = root.querySelector("#mr-ov-replay");
    const ovSetup = root.querySelector("#mr-ov-setup");
    const heartVig = root.querySelector("#mr-heart-vig");
    const blindOv = root.querySelector("#mr-blind-ov");
    const crosshair = root.querySelector("#mr-crosshair");
    const timerEl = root.querySelector("#mr-timer");
    const aliveEl = root.querySelector("#mr-alive");
    const blackoutPill = root.querySelector("#mr-blackout-pill");
    const toastEl = root.querySelector("#mr-toast");
    const promptEl = root.querySelector("#mr-prompt");
    const torchLbl = root.querySelector("#mr-torch-lbl");
    const clueLbl = root.querySelector("#mr-clue-lbl");
    const stamFill = root.querySelector("#mr-stam-fill");
    const weaponLbl = root.querySelector("#mr-weapon-lbl");
    const abilityRow = root.querySelector("#mr-ability-row");

    // --- SCÈNE 3D ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mapCfg.sky);
    scene.fog = new THREE.Fog(mapCfg.fogCol, mapCfg.fogNear, mapCfg.fogFar);

    const camera = new THREE.PerspectiveCamera(76, hostEl.clientWidth / hostEl.clientHeight, 0.1, 90);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    hostEl.appendChild(renderer.domElement);

    const ambLight = new THREE.HemisphereLight(mapCfg.ambientCol, 0x090b12, mapCfg.ambientInt);
    scene.add(ambLight);

    // Lampe torche dynamique fixée sur la caméra !
    const flashlight = new THREE.SpotLight(0xfff6d6, 3.8, 22, Math.PI / 5.2, 0.45, 1.3);
    flashlight.position.set(-0.18, -0.1, 0);
    flashlight.target.position.set(0, -0.05, -10);
    camera.add(flashlight);
    camera.add(flashlight.target);

    // Lumière douce proche pour voir ses propres mains
    const localGlow = new THREE.PointLight(0x94a3b8, 0.45, 4.5);
    camera.add(localGlow);

    const fpRig = createFirstPersonRig();
    camera.add(fpRig);

    const { colliders, worldMeshes, roomLights, flickeringLights, waypoints } = buildMurderMap(scene, mapCfg.id);
    const wpById = new Map(waypoints.map((w) => [w.id, w]));

    // --- ÉTAT LOCAL JOUEUR ---
    const initP = initialState.playersPos?.[ctx.myId] || { x: 0, y: 0, z: 0, yaw: 0 };
    const pos = new THREE.Vector3(initP.x || 0, 0, initP.z || 0);
    let vy = 0, yaw = initP.yaw || 0, pitch = 0, onGround = true;
    let isCrouching = false, curEye = EYE_STAND, stamina = 100;
    let myAlive = amInRoster;
    let myHasGun = myRole === "sheriff";
    let myClues = 0;
    let weaponDrawn = "none"; // "none" | "knife" | "gun"
    let flashlightOn = true;
    let sensitivity = parseFloat(sensSlider.value) || 1.3;
    let isLocked = false, matchEnded = false;

    let lastSlashAt = 0, lastThrowAt = 0, lastGunShotAt = 0;
    let swingProg = 0, gunRecoil = 0, gunFlashUntil = 0;
    let blindUntil = 0, lastHeartbeatAt = 0, lastNetSync = 0;
    let publishedScore = false;
    let lastBlackoutPlayed = 0;

    const keys = {};
    const suspectMeshes = new Map();
    const clueMeshes = new Map();
    const corpseMeshes = new Map();
    const footprints = []; // traces de pas rouges (visibles par le Tueur)
    const activeFX = [];   // tracers revolver, couteaux lancés, particules sang
    const seenActions = new Set();
    const seenFx = new Set();
    const raycaster = new THREE.Raycaster();

    // Mesh du revolver tombé au sol
    const droppedGunGroup = new THREE.Group();
    const dgMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.48), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    const dgBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.25, 2.2, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    dgBeacon.position.y = 1.1;
    const dgLight = new THREE.PointLight(0xfacc15, 2.0, 8);
    dgLight.position.y = 0.6;
    const dgTag = createNameSprite("🔫 REVOLVER — [E] RAMASSER", "#facc15");
    dgTag.position.y = 1.15;
    droppedGunGroup.add(dgMesh, dgBeacon, dgLight, dgTag);
    droppedGunGroup.visible = false;
    scene.add(droppedGunGroup);

    // Simulation locale des Bots (Hôte uniquement)
    const botBrains = new Map();
    if (ctx.isHost()) {
      Object.values(initialState.roster || {}).forEach((p) => {
        if (!p.isBot) return;
        const pInit = initialState.playersPos?.[p.id] || { x: p.spawnX || 0, z: p.spawnZ || 0 };
        botBrains.set(p.id, {
          id: p.id,
          x: pInit.x,
          z: pInit.z,
          yaw: Math.random() * Math.PI * 2,
          wpId: null,
          targetWpId: null,
          waitUntil: performance.now() + 800 + Math.random() * 1400,
          lastActionAt: 0,
          weaponDrawn: "none",
          flashlightOn: true,
          seenKillerAt: 0
        });
      });
    }
    let lastBotSyncAt = 0;

    let toastTimer = null;
    function showToast(msg, col = "#ffb703") {
      toastEl.textContent = msg;
      toastEl.style.color = col;
      toastEl.style.borderColor = col;
      toastEl.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
    }

    // --- COLLISIONS & PHYSIQUE ---
    function pointHitsWall(x, z, r = PLAYER_RADIUS) {
      if (x < mapCfg.bounds.minX || x > mapCfg.bounds.maxX || z < mapCfg.bounds.minZ || z > mapCfg.bounds.maxZ) return true;
      for (const b of colliders) {
        if (b.maxY < 0.25) continue;
        if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) return true;
      }
      return false;
    }

    function segmentBlocked(x1, z1, x2, z2) {
      const dist = Math.hypot(x2 - x1, z2 - z1);
      const steps = Math.max(2, Math.ceil(dist / 0.7));
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (pointHitsWall(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 0.25)) return true;
      }
      return false;
    }

    function moveLocalPlayer(dx, dz, dt) {
      if (!myAlive) {
        // Spectateur : vol libre dans la map !
        pos.x = Math.max(mapCfg.bounds.minX, Math.min(mapCfg.bounds.maxX, pos.x + dx));
        pos.z = Math.max(mapCfg.bounds.minZ, Math.min(mapCfg.bounds.maxZ, pos.z + dz));
        const up = (keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0);
        pos.y = Math.max(0.6, Math.min(3.5, pos.y + up * 5.2 * dt));
        return;
      }
      if (!pointHitsWall(pos.x + dx, pos.z)) pos.x += dx;
      if (!pointHitsWall(pos.x, pos.z + dz)) pos.z += dz;
      vy = Math.max(-24, vy - GRAVITY * dt);
      pos.y += vy * dt;
      if (pos.y <= 0) { pos.y = 0; vy = 0; onGround = true; }
    }

    // --- FX VISUELS (TRACER, COUTEAU LANCÉ, SANG) ---
    function spawnTracer(p1, p2, col = 0xfacc15) {
      const dir = p2.clone().sub(p1);
      const len = dir.length();
      if (len < 0.1) return;
      const geo = new THREE.CylinderGeometry(0.025, 0.025, len, 6);
      geo.rotateX(Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(p1).addScaledVector(dir, 0.5);
      m.lookAt(p2);
      scene.add(m);
      activeFX.push({ mesh: m, life: 0.28, maxLife: 0.28, type: "fade" });
    }

    function spawnBloodBurst(pt) {
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.11, 0.11),
          new THREE.MeshBasicMaterial({ color: 0xb91c1c, transparent: true, opacity: 0.95 })
        );
        m.position.copy(pt);
        scene.add(m);
        activeFX.push({
          mesh: m, life: 0.65, maxLife: 0.65, type: "part",
          vel: new THREE.Vector3((Math.random() - 0.5) * 4, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 4)
        });
      }
    }

    function spawnThrownKnife(origin, dir, isMine) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.09, 0.45),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      m.position.copy(origin);
      m.lookAt(origin.clone().add(dir));
      scene.add(m);
      activeFX.push({
        mesh: m,
        life: 1.5,
        maxLife: 1.5,
        type: "knife",
        vel: dir.clone().multiplyScalar(22),
        isMine
      });
    }

    function emitVisualFX(payload) {
      const fid = `fx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      seenFx.add(fid);
      ctx.setData(`fxEvents/${fid}`, { ...payload, id: fid, fromId: ctx.myId, ts: Date.now() });
    }

    // --- ACTIONS RÉSEAU (CLIENT -> HÔTE AUTORITAIRE) ---
    function dispatchAction(act) {
      if (ctx.isHost()) {
        processActionOnHost({ ...act, fromId: act.fromId || ctx.myId });
        return;
      }
      const aid = `ac_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      ctx.setData(`actions/${aid}`, { ...act, id: aid, fromId: ctx.myId, ts: Date.now() });
    }

    function checkWinConditionOnHost(roster) {
      if (!ctx.isHost() || matchEnded) return;
      const list = Object.values(roster || {});
      const killer = list.find((p) => p.role === "murderer");
      const aliveInnocents = list.filter((p) => p.role !== "murderer" && p.alive);

      if (!killer || !killer.alive) {
        finishMatchOnHost(roster, "innocents", "Le Tueur a été neutralisé !");
      } else if (aliveInnocents.length === 0) {
        finishMatchOnHost(roster, "murderer", "Le Tueur a éliminé tous les survivants !");
      }
    }

    async function finishMatchOnHost(roster, winner, winReason) {
      if (!ctx.isHost() || matchEnded) return;
      await ctx.updateData("", { phase: "ended", winner, winReason });

      if (publishedScore) return;
      publishedScore = true;

      const list = Object.values(roster || {});
      const humans = list.filter((p) => !p.isBot);
      if (humans.length === 0) return;

      const playersPayload = humans.map((p) => {
        const won = (winner === "murderer" && p.role === "murderer") ||
                    (winner !== "murderer" && p.role !== "murderer");
        return {
          name: p.name,
          color: p.color,
          pts: won ? 1 : 0,
          wins: won ? 1 : 0,
          kills: p.kills || 0,
          games: 1
        };
      });

      if (ctx.saveRecord) {
        humans.forEach((p) => {
          const won = (winner === "murderer" && p.role === "murderer") ||
                      (winner !== "murderer" && p.role !== "murderer");
          if (!won) return;
          const k = p.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 24) || p.id;
          const prev = allRecords[k] || { wins: 0, kills: 0 };
          ctx.saveRecord("murder", k, {
            name: p.name,
            color: p.color,
            wins: (prev.wins || 0) + 1,
            kills: (prev.kills || 0) + (p.kills || 0),
            scoreLabel: `${(prev.wins || 0) + 1} victoire${(prev.wins || 0) + 1 > 1 ? "s" : ""}`,
            sortValue: ((prev.wins || 0) + 1) * 100 + (prev.kills || 0) + (p.kills || 0),
            ts: Date.now()
          });
        });
      }

      const killer = list.find((p) => p.role === "murderer");
      ctx.publishScore?.(latestState?.matchId || Date.now(), playersPayload, {
        title: winner === "murderer" ? `🔪 Victoire Tueur (${killer?.name || "?"})` : `🔫 Victoire Innocents`,
        scoreLabel: `${mapCfg.icon} ${mapCfg.name}`,
        detail: winReason,
        sortValue: Date.now()
      });
    }

    function processActionOnHost(act) {
      if (!ctx.isHost() || !latestState || latestState.phase !== "playing") return;
      const roster = JSON.parse(JSON.stringify(latestState.roster || {}));
      const actor = roster[act.fromId];
      if (!actor || !actor.alive) return;

      if (act.type === "kill") {
        const target = roster[act.targetId];
        if (!target || !target.alive || target.id === actor.id) return;
        const pPos = (target.id === ctx.myId)
          ? { x: pos.x, z: pos.z }
          : (latestState.playersPos?.[target.id] || { x: target.spawnX || 0, z: target.spawnZ || 0 });

        target.alive = false;
        const patch = {
          [`roster/${target.id}/alive`]: false,
          [`corpses/${target.id}`]: {
            id: target.id,
            name: target.name,
            alias: target.alias,
            color: target.color,
            aliasColor: target.aliasColor,
            x: Math.round(pPos.x * 100) / 100,
            z: Math.round(pPos.z * 100) / 100,
            diedAt: serverNow()
          }
        };

        if (act.by === "knife" && actor.role === "murderer") {
          actor.kills = (actor.kills || 0) + 1;
          patch[`roster/${actor.id}/kills`] = actor.kills;
          // Si le Shérif (ou un innocent armé) meurt, son revolver tombe au sol !
          if (target.hasGun) {
            target.hasGun = false;
            patch[`roster/${target.id}/hasGun`] = false;
            patch.droppedGun = {
              x: Math.round(pPos.x * 100) / 100,
              z: Math.round(pPos.z * 100) / 100,
              droppedAt: serverNow(),
              forbiddenId: null,
              forbiddenUntil: 0
            };
          }
        } else if (act.by === "gun" && actor.hasGun) {
          if (target.role === "murderer") {
            actor.kills = (actor.kills || 0) + 1;
            patch[`roster/${actor.id}/kills`] = actor.kills;
          } else {
            // BAVURE ! Le tireur lâche son revolver et est aveuglé 4.5s
            actor.hasGun = false;
            patch[`roster/${actor.id}/hasGun`] = false;
            const aPos = (actor.id === ctx.myId)
              ? { x: pos.x, z: pos.z }
              : (latestState.playersPos?.[actor.id] || { x: 0, z: 0 });
            patch.droppedGun = {
              x: Math.round(aPos.x * 100) / 100,
              z: Math.round(aPos.z * 100) / 100,
              droppedAt: serverNow(),
              forbiddenId: actor.id,
              forbiddenUntil: serverNow() + 8000
            };
            patch[`fxEvents/bav_${Date.now()}`] = {
              id: `bav_${Date.now()}`, type: "bavure", shooterId: actor.id, ts: Date.now()
            };
          }
        }

        ctx.updateData("", patch);
        checkWinConditionOnHost(roster);
      } else if (act.type === "clue") {
        if (actor.role === "murderer") return;
        const cl = latestState.clues?.[act.clueId];
        if (!cl || cl.taken) return;
        const newClues = (actor.clues || 0) + 1;
        const gotGun = !actor.hasGun && newClues >= CLUES_FOR_GUN;
        const patch = {
          [`clues/${act.clueId}/taken`]: true,
          [`roster/${actor.id}/clues`]: newClues
        };
        if (gotGun) patch[`roster/${actor.id}/hasGun`] = true;
        ctx.updateData("", patch);
      } else if (act.type === "pick_gun") {
        if (actor.role === "murderer" || actor.hasGun) return;
        const dg = latestState.droppedGun;
        if (!dg) return;
        if (dg.forbiddenId === actor.id && serverNow() < (dg.forbiddenUntil || 0)) return;
        ctx.updateData("", {
          droppedGun: null,
          [`roster/${actor.id}/hasGun`]: true
        });
      } else if (act.type === "blackout") {
        if (actor.role !== "murderer") return;
        const now = serverNow();
        if (now < (latestState.blackoutCdUntil || 0)) return;
        ctx.updateData("", {
          blackoutUntil: now + BLACKOUT_DUR_MS,
          blackoutCdUntil: now + BLACKOUT_CD_MS
        });
      }
    }

    // --- ATTAQUES DU JOUEUR LOCAL ---
    function toggleWeaponDraw() {
      if (!myAlive || matchEnded) return;
      if (myRole === "murderer") {
        weaponDrawn = weaponDrawn === "knife" ? "none" : "knife";
      } else if (myHasGun) {
        weaponDrawn = weaponDrawn === "gun" ? "none" : "gun";
      } else {
        weaponDrawn = "none";
      }
      fxAudio.click();
      updateBottomHUD();
      syncPose(true);
    }

    function performPrimaryAttack() {
      const now = performance.now();
      if (!isLocked || !myAlive || matchEnded || Date.now() < blindUntil) return;

      if (myRole === "murderer") {
        if (weaponDrawn !== "knife") { weaponDrawn = "knife"; updateBottomHUD(); syncPose(true); }
        if (now - lastSlashAt < KNIFE_SLASH_CD) return;
        lastSlashAt = now;
        swingProg = 1.0;
        fxAudio.slash();

        const fwd = new THREE.Vector3();
        camera.getWorldDirection(fwd);
        let bestId = null, bestDist = KNIFE_RANGE;

        for (const [pid, sm] of suspectMeshes.entries()) {
          if (!sm.visible) continue;
          const targetPt = sm.position.clone().add(new THREE.Vector3(0, 1.1, 0));
          const toT = targetPt.sub(camera.position);
          const d = toT.length();
          if (d < bestDist && fwd.dot(toT.normalize()) > 0.58) {
            if (!segmentBlocked(pos.x, pos.z, sm.position.x, sm.position.z)) {
              bestDist = d; bestId = pid;
            }
          }
        }
        if (bestId) {
          const sm = suspectMeshes.get(bestId);
          spawnBloodBurst(sm.position.clone().add(new THREE.Vector3(0, 1.1, 0)));
          fxAudio.killSting();
          dispatchAction({ type: "kill", targetId: bestId, by: "knife" });
          emitVisualFX({ type: "blood", x: sm.position.x, z: sm.position.z });
        }
        return;
      }

      if (myHasGun) {
        if (weaponDrawn !== "gun") { weaponDrawn = "gun"; updateBottomHUD(); syncPose(true); }
        if (now - lastGunShotAt < GUN_RELOAD_MS) return;
        lastGunShotAt = now;
        gunRecoil = 1.0;
        gunFlashUntil = now + 70;
        fxAudio.gunshot();

        const origin = camera.position.clone();
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);

        raycaster.set(origin, dir);
        raycaster.far = 55;
        const wHits = raycaster.intersectObjects(worldMeshes, false);
        const maxDist = wHits.length > 0 ? wHits[0].distance : 55;
        let hitPt = origin.clone().addScaledVector(dir, maxDist);

        let hitPid = null, bestD = maxDist;
        for (const [pid, sm] of suspectMeshes.entries()) {
          if (!sm.visible) continue;
          const bodyC = new THREE.Vector3(sm.position.x, 1.05, sm.position.z);
          const headC = new THREE.Vector3(sm.position.x, 1.62, sm.position.z);
          const t = bodyC.clone().sub(origin).dot(dir);
          if (t < 0.2 || t > bestD) continue;
          const closest = origin.clone().addScaledVector(dir, t);
          if (closest.distanceTo(bodyC) <= 0.56 || closest.distanceTo(headC) <= 0.42) {
            bestD = t; hitPid = pid; hitPt = closest;
          }
        }

        const startPt = origin.clone().addScaledVector(dir, 0.55);
        spawnTracer(startPt, hitPt, 0xfacc15);
        emitVisualFX({
          type: "shot",
          x1: startPt.x, y1: startPt.y, z1: startPt.z,
          x2: hitPt.x, y2: hitPt.y, z2: hitPt.z
        });

        if (hitPid) {
          spawnBloodBurst(hitPt);
          fxAudio.killSting();
          dispatchAction({ type: "kill", targetId: hitPid, by: "gun" });
          emitVisualFX({ type: "blood", x: hitPt.x, z: hitPt.z });
        }
      }
    }

    function performKnifeThrow() {
      const now = performance.now();
      if (!isLocked || !myAlive || matchEnded || myRole !== "murderer") return;
      if (now - lastThrowAt < KNIFE_THROW_CD) {
        showToast("🔪 Lancer en recharge...", "#94a3b8");
        return;
      }
      if (weaponDrawn !== "knife") { weaponDrawn = "knife"; updateBottomHUD(); syncPose(true); }
      lastThrowAt = now;
      swingProg = 1.0;
      fxAudio.slash();

      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const orig = camera.position.clone().addScaledVector(dir, 0.55);
      spawnThrownKnife(orig, dir, true);
      emitVisualFX({
        type: "knife_throw",
        x1: orig.x, y1: orig.y, z1: orig.z,
        dx: dir.x, dy: dir.y, dz: dir.z
      });
    }

    function findNearInteractable() {
      if (!myAlive || matchEnded) return null;

      // Revolver au sol
      if (myRole !== "murderer" && !myHasGun && latestState?.droppedGun) {
        const dg = latestState.droppedGun;
        if (Math.hypot(pos.x - dg.x, pos.z - dg.z) < 2.2) {
          const blocked = dg.forbiddenId === ctx.myId && serverNow() < (dg.forbiddenUntil || 0);
          return { kind: "gun", blocked };
        }
      }

      // Indice proche
      if (myRole !== "murderer") {
        for (const [cid, cm] of clueMeshes.entries()) {
          if (cm.visible && Math.hypot(pos.x - cm.position.x, pos.z - cm.position.z) < 2.1) {
            return { kind: "clue", id: cid };
          }
        }
      }

      // Cadavre proche
      for (const [cid, cp] of corpseMeshes.entries()) {
        if (Math.hypot(pos.x - cp.position.x, pos.z - cp.position.z) < 2.4) {
          return { kind: "corpse", data: cp.userData.corpse };
        }
      }
      return null;
    }

    function handleInteract() {
      const near = findNearInteractable();
      if (!near) return;
      if (near.kind === "gun") {
        if (near.blocked) { showToast("😵‍💫 Tu viens de faire une bavure, attends quelques secondes !", "#ef4444"); return; }
        fxAudio.clue();
        dispatchAction({ type: "pick_gun" });
        showToast("🔫 TU AS RÉCUPÉRÉ LE REVOLVER !", "#facc15");
      } else if (near.kind === "clue") {
        fxAudio.clue();
        dispatchAction({ type: "clue", clueId: near.id });
      } else if (near.kind === "corpse") {
        const c = near.data;
        const ago = Math.max(1, Math.round((serverNow() - (c.diedAt || serverNow())) / 1000));
        const who = anonMode ? c.alias : c.name;
        fxAudio.click();
        showToast(`💀 Cadavre de ${who} — mort il y a ${ago}s !`, "#ef4444");
      }
    }

    function updateBottomHUD() {
      torchLbl.textContent = flashlightOn ? "🔦 Lampe : ON [F]" : "🌑 Lampe : OFF [F]";
      clueLbl.textContent = myRole === "murderer"
        ? "🩸 Piste : active"
        : (myHasGun ? "🔫 Arme secrète prête" : `🔍 Indices : ${myClues} / ${CLUES_FOR_GUN}`);

      crosshair.classList.toggle("armed", weaponDrawn !== "none");
      if (!myAlive) {
        weaponLbl.textContent = "👻 Fantôme (ZQSD + Espace/C)";
        abilityRow.innerHTML = "";
        return;
      }

      if (weaponDrawn === "knife") weaponLbl.textContent = "🔪 Couteau en main (VISIBLE !)";
      else if (weaponDrawn === "gun") weaponLbl.textContent = "🔫 Revolver en main";
      else weaponLbl.textContent = "✋ Mains vides (Discret)";

      const pills = [];
      if (myRole === "murderer") {
        const thRem = Math.max(0, Math.ceil((lastThrowAt + KNIFE_THROW_CD - performance.now()) / 1000));
        const boRem = Math.max(0, Math.ceil(((latestState?.blackoutCdUntil || 0) - serverNow()) / 1000));
        pills.push(`<span class="mr-ab-pill" style="border-color:${thRem > 0 ? "#64748b" : "#ef4444"};">🔪 [Clic D] Lancer ${thRem > 0 ? `${thRem}s` : "PRÊT"}</span>`);
        pills.push(`<span class="mr-ab-pill" style="border-color:${boRem > 0 ? "#64748b" : "#f59e0b"};">⚡ [X] Blackout ${boRem > 0 ? `${boRem}s` : "PRÊT"}</span>`);
      } else if (myHasGun) {
        const relRem = Math.max(0, (lastGunShotAt + GUN_RELOAD_MS - performance.now()) / 1000);
        pills.push(`<span class="mr-ab-pill" style="border-color:${relRem > 0 ? "#f59e0b" : "#38bdf8"};">🔫 ${relRem > 0 ? `Recharge ${relRem.toFixed(1)}s` : "Balle chambrée"}</span>`);
      }
      abilityRow.innerHTML = pills.join("");
    }

    function syncPose(force = false) {
      if (!amInRoster || !myAlive || matchEnded) return;
      const now = performance.now();
      if (!force && now - lastNetSync < 85) return;
      lastNetSync = now;
      ctx.updateData(`playersPos/${ctx.myId}`, {
        x: Math.round(pos.x * 100) / 100,
        y: Math.round(pos.y * 100) / 100,
        z: Math.round(pos.z * 100) / 100,
        yaw: Math.round(yaw * 1000) / 1000,
        crouch: isCrouching,
        weaponDrawn,
        flashlightOn,
        ts: Date.now()
      });
    }

    // --- IA DES BOTS (HÔTE UNIQUEMENT) ---
    function nearestWaypoint(x, z) {
      let best = waypoints[0], bestD = Infinity;
      for (const w of waypoints) {
        const d = Math.hypot(w.x - x, w.z - z);
        if (d < bestD) { bestD = d; best = w; }
      }
      return best;
    }

    function tickBotsOnHost(nowPerf, dt) {
      if (!ctx.isHost() || matchEnded || !latestState || botBrains.size === 0) return;
      const roster = latestState.roster || {};
      const pPos = latestState.playersPos || {};

      // Liste des positions vivantes
      const aliveList = Object.values(roster).filter((p) => p.alive).map((p) => {
        if (p.id === ctx.myId) return { ...p, x: pos.x, z: pos.z, weaponDrawn };
        const b = botBrains.get(p.id);
        if (b) return { ...p, x: b.x, z: b.z, weaponDrawn: b.weaponDrawn };
        const pp = pPos[p.id] || { x: p.spawnX || 0, z: p.spawnZ || 0, weaponDrawn: "none" };
        return { ...p, x: pp.x, z: pp.z, weaponDrawn: pp.weaponDrawn || "none" };
      });

      const killerObj = aliveList.find((p) => p.role === "murderer");

      for (const bot of botBrains.values()) {
        const rInfo = roster[bot.id];
        if (!rInfo || !rInfo.alive) continue;

        let desiredX = null, desiredZ = null;
        let speed = 4.2;

        if (rInfo.role === "murderer") {
          // Bot Tueur : traque la victime la plus proche, sort le couteau à < 4.5m, déclenche Blackout !
          let prey = null, preyD = Infinity;
          for (const other of aliveList) {
            if (other.id === bot.id) continue;
            const d = Math.hypot(other.x - bot.x, other.z - bot.z);
            if (d < preyD) { preyD = d; prey = other; }
          }

          if (prey && preyD < 10 && nowPerf > (latestState.blackoutCdUntil || 0) && Math.random() < 0.008) {
            processActionOnHost({ type: "blackout", fromId: bot.id });
          }

          if (prey && preyD < 7.5 && !segmentBlocked(bot.x, bot.z, prey.x, prey.z)) {
            desiredX = prey.x; desiredZ = prey.z;
            speed = 5.4;
            bot.weaponDrawn = preyD < 4.2 ? "knife" : "none";
            if (preyD < 2.15 && nowPerf - bot.lastActionAt > 1800) {
              bot.lastActionAt = nowPerf;
              processActionOnHost({ type: "kill", fromId: bot.id, targetId: prey.id, by: "knife" });
              emitVisualFX({ type: "blood", x: prey.x, z: prey.z });
            }
          } else {
            bot.weaponDrawn = "none";
          }
        } else {
          // Bot Innocent ou Shérif
          // Si le bot voit le Tueur avec son couteau en main : le Shérif tire, l'innocent fuit !
          if (killerObj && killerObj.weaponDrawn === "knife") {
            const dK = Math.hypot(killerObj.x - bot.x, killerObj.z - bot.z);
            if (dK < 11 && !segmentBlocked(bot.x, bot.z, killerObj.x, killerObj.z)) {
              bot.seenKillerAt = nowPerf;
              if (rInfo.hasGun && nowPerf - bot.lastActionAt > 2400) {
                bot.weaponDrawn = "gun";
                bot.yaw = Math.atan2(-(killerObj.x - bot.x), -(killerObj.z - bot.z));
                bot.lastActionAt = nowPerf;
                // 65% de précision pour rester jouable et tendu
                emitVisualFX({
                  type: "shot",
                  x1: bot.x, y1: 1.4, z1: bot.z,
                  x2: killerObj.x, y2: 1.2, z2: killerObj.z
                });
                if (Math.random() < 0.65) {
                  processActionOnHost({ type: "kill", fromId: bot.id, targetId: killerObj.id, by: "gun" });
                  emitVisualFX({ type: "blood", x: killerObj.x, z: killerObj.z });
                }
              }
            }
          } else {
            bot.weaponDrawn = "none";
          }

          // Ramasse un indice s'il passe juste à côté
          for (const [cid, cm] of clueMeshes.entries()) {
            if (cm.visible && Math.hypot(bot.x - cm.position.x, bot.z - cm.position.z) < 1.6) {
              processActionOnHost({ type: "clue", fromId: bot.id, clueId: cid });
              break;
            }
          }
        }

        // Navigation fluide par waypoints quand pas en poursuite directe
        if (desiredX === null) {
          if (nowPerf < bot.waitUntil) continue;
          if (!bot.targetWpId) {
            const curWp = bot.wpId ? wpById.get(bot.wpId) : nearestWaypoint(bot.x, bot.z);
            bot.wpId = curWp.id;
            const choices = curWp.links || [];
            bot.targetWpId = choices[Math.floor(Math.random() * choices.length)] || curWp.id;
          }
          const tgt = wpById.get(bot.targetWpId);
          if (tgt) {
            desiredX = tgt.x; desiredZ = tgt.z;
            if (Math.hypot(tgt.x - bot.x, tgt.z - bot.z) < 0.6) {
              bot.wpId = tgt.id;
              bot.targetWpId = null;
              if (Math.random() < 0.35) bot.waitUntil = nowPerf + 500 + Math.random() * 1400;
            }
          }
        }

        if (desiredX !== null) {
          const dx = desiredX - bot.x;
          const dz = desiredZ - bot.z;
          const dist = Math.hypot(dx, dz) || 1;
          const step = Math.min(dist, speed * dt);
          const vx = (dx / dist) * step;
          const vz = (dz / dist) * step;
          if (!pointHitsWall(bot.x + vx, bot.z, 0.38)) bot.x += vx;
          if (!pointHitsWall(bot.x, bot.z + vz, 0.38)) bot.z += vz;
          bot.yaw = Math.atan2(-dx, -dz);
        }

        // Met à jour directement le mesh du bot côté hôte
        const sm = suspectMeshes.get(bot.id);
        if (sm) {
          sm.userData.targetPos.set(bot.x, 0, bot.z);
          sm.userData.targetYaw = bot.yaw;
          sm.userData.weaponDrawn = bot.weaponDrawn;
          sm.userData.flashlightOn = bot.flashlightOn;
        }
      }

      if (nowPerf - lastBotSyncAt >= 135) {
        lastBotSyncAt = nowPerf;
        const patch = {};
        for (const bot of botBrains.values()) {
          if (!roster[bot.id]?.alive) continue;
          patch[`playersPos/${bot.id}`] = {
            x: Math.round(bot.x * 100) / 100,
            y: 0,
            z: Math.round(bot.z * 100) / 100,
            yaw: Math.round(bot.yaw * 1000) / 1000,
            crouch: false,
            weaponDrawn: bot.weaponDrawn,
            flashlightOn: bot.flashlightOn,
            ts: Date.now()
          };
        }
        if (Object.keys(patch).length > 0) ctx.updateData("", patch);
      }
    }

    // --- SYNCHRONISATION FIREBASE ---
    function handleStateUpdate(st) {
      if (!st) return;
      const roster = st.roster || {};
      const pPos = st.playersPos || {};

      // Mise à jour de mon propre statut
      const me = roster[ctx.myId];
      if (me) {
        if (myAlive && !me.alive) {
          myAlive = false;
          weaponDrawn = "none";
          fxAudio.killSting();
          showToast("💀 TU AS ÉTÉ ASSASSINÉ ! Mode Fantôme activé", "#ef4444");
        }
        if (!myHasGun && me.hasGun) {
          myHasGun = true;
          fxAudio.clue();
          showToast("🔫 TU AS OBTENU UN REVOLVER ! Appuie sur [A] ou [Clic G]", "#facc15");
        }
        if (myHasGun && !me.hasGun) {
          myHasGun = false;
          if (weaponDrawn === "gun") weaponDrawn = "none";
        }
        if ((me.clues || 0) > myClues) {
          myClues = me.clues;
          if (!myHasGun) showToast(`🔍 Indice trouvé (${myClues} / ${CLUES_FOR_GUN})`, "#00d4ff");
        }
      }

      // Effet sonore blackout
      if (st.blackoutUntil && st.blackoutUntil > lastBlackoutPlayed && st.blackoutUntil > serverNow()) {
        lastBlackoutPlayed = st.blackoutUntil;
        fxAudio.blackout();
        showToast("⚡ SABOTAGE ! TOUTES LES LUMIÈRES SONT COUPÉES !", "#ef4444");
      }

      // Meshes des autres suspects (joueurs + bots)
      let aliveCount = 0;
      Object.values(roster).forEach((p) => {
        if (p.alive) aliveCount++;
        if (p.id === ctx.myId) return;
        let sm = suspectMeshes.get(p.id);
        if (!sm) {
          sm = createSuspectMesh(p, anonMode);
          const sp = pPos[p.id] || { x: p.spawnX || 0, z: p.spawnZ || 0 };
          sm.position.set(sp.x || 0, 0, sp.z || 0);
          scene.add(sm);
          suspectMeshes.set(p.id, sm);
        }
        sm.visible = Boolean(p.alive);
        if (!p.isBot || !ctx.isHost()) {
          const pp = pPos[p.id];
          if (pp) {
            sm.userData.targetPos.set(pp.x || 0, pp.y || 0, pp.z || 0);
            sm.userData.targetYaw = pp.yaw || 0;
            sm.userData.weaponDrawn = pp.weaponDrawn || "none";
            sm.userData.flashlightOn = pp.flashlightOn !== false;
          }
        }
      });
      aliveEl.textContent = `👥 ${aliveCount} en vie`;

      // Indices 3D
      Object.values(st.clues || {}).forEach((cl) => {
        let cm = clueMeshes.get(cl.id);
        if (!cm) {
          const g = new THREE.Group();
          const orb = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.24, 0),
            new THREE.MeshBasicMaterial({ color: 0x00d4ff })
          );
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.32, 0.03, 6, 16),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
          );
          g.add(orb, ring);
          g.position.set(cl.x, cl.y || 0.55, cl.z);
          scene.add(g);
          clueMeshes.set(cl.id, g);
          cm = g;
        }
        cm.visible = !cl.taken && myRole !== "murderer";
      });

      // Cadavres
      Object.values(st.corpses || {}).forEach((cp) => {
        if (!corpseMeshes.has(cp.id)) {
          const cm = createCorpseMesh(cp, anonMode);
          cm.position.set(cp.x, 0, cp.z);
          cm.userData.corpse = cp;
          scene.add(cm);
          corpseMeshes.set(cp.id, cm);
        }
      });

      // Revolver au sol
      if (st.droppedGun) {
        droppedGunGroup.visible = true;
        droppedGunGroup.position.set(st.droppedGun.x, 0.22, st.droppedGun.z);
      } else {
        droppedGunGroup.visible = false;
      }

      // Traitement des actions clients côté Hôte
      if (ctx.isHost() && st.phase === "playing" && st.actions) {
        const clean = {};
        let dirty = false;
        Object.entries(st.actions).forEach(([ak, a]) => {
          if (!a) return;
          clean[`actions/${ak}`] = null;
          dirty = true;
          if (seenActions.has(a.id)) return;
          seenActions.add(a.id);
          processActionOnHost(a);
        });
        if (dirty) ctx.updateData("", clean);
      }

      // FX distants (coups de feu, lancers de couteau, sang, bavure)
      Object.values(st.fxEvents || {}).forEach((ev) => {
        if (!ev || seenFx.has(ev.id)) return;
        seenFx.add(ev.id);
        if (Date.now() - (ev.ts || 0) > 2500) return;

        if (ev.type === "shot") {
          fxAudio.gunshot();
          spawnTracer(new THREE.Vector3(ev.x1, ev.y1, ev.z1), new THREE.Vector3(ev.x2, ev.y2, ev.z2), 0xfacc15);
        } else if (ev.type === "knife_throw") {
          fxAudio.slash();
          spawnThrownKnife(new THREE.Vector3(ev.x1, ev.y1, ev.z1), new THREE.Vector3(ev.dx, ev.dy, ev.dz), false);
        } else if (ev.type === "blood") {
          fxAudio.killSting();
          spawnBloodBurst(new THREE.Vector3(ev.x, 1.0, ev.z));
        } else if (ev.type === "bavure") {
          if (ev.shooterId === ctx.myId) {
            blindUntil = Date.now() + 4500;
            showToast("😵‍💫 BAVURE ! Tu as tué un innocent !", "#ef4444");
          } else {
            showToast("⚠️ BAVURE ! Le revolver est tombé au sol !", "#facc15");
          }
        }
      });

      // Fin de manche
      if (st.phase === "ended" && !matchEnded) {
        matchEnded = true;
        if (document.pointerLockElement) { try { document.exitPointerLock(); } catch {} }
        const isMurderWin = st.winner === "murderer";
        ovTitle.textContent = isMurderWin ? "🔪 VICTOIRE DU TUEUR !" : "🏆 VICTOIRE DES INNOCENTS !";
        ovTitle.style.color = isMurderWin ? "#ef4444" : "#22c55e";
        ovSub.textContent = st.winReason || "Fin de la manche.";

        const roleTag = (r) => r === "murderer"
          ? `<span style="color:#ef4444;font-weight:900;">🔪 TUEUR</span>`
          : (r === "sheriff"
              ? `<span style="color:#38bdf8;font-weight:900;">🔫 SHÉRIF</span>`
              : `<span style="color:#22c55e;font-weight:800;">🔍 INNOCENT</span>`);

        ovRecap.innerHTML = Object.values(roster).map((p) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
            <span>${p.alive ? "🟢" : "💀"} <strong style="color:${p.color};">${ctx.esc(p.name)}</strong> ${anonMode ? `<small style="color:#94a3b8;">(${ctx.esc(p.alias)})</small>` : ""}</span>
            <span>${roleTag(p.role)}</span>
          </div>
        `).join("");
        ovRecap.classList.remove("hidden");
        sensRow.style.display = "none";
        playBtn.classList.add("hidden");
        ovReplay.classList.toggle("hidden", !ctx.isHost());
        ovSetup.classList.toggle("hidden", !ctx.isHost());
        overlay.classList.remove("hidden");
      }

      updateBottomHUD();
    }

    // --- ÉVÉNEMENTS CLAVIER / SOURIS ---
    function requestLock() {
      if (matchEnded) return;
      try { const p = renderer.domElement.requestPointerLock(); if (p?.catch) p.catch(() => {}); } catch {}
    }

    const onLockChange = () => {
      isLocked = document.pointerLockElement === renderer.domElement;
      if (!matchEnded) overlay.classList.toggle("hidden", isLocked);
      if (!isLocked) Object.keys(keys).forEach((k) => { keys[k] = false; });
    };
    const onMouseMove = (e) => {
      if (!isLocked) return;
      const f = 0.0019 * sensitivity;
      yaw -= e.movementX * f;
      pitch = Math.max(-Math.PI / 2 + 0.08, Math.min(Math.PI / 2 - 0.08, pitch - e.movementY * f));
    };
    const onMouseDown = (e) => {
      if (!isLocked || matchEnded) return;
      if (e.button === 0) performPrimaryAttack();
      else if (e.button === 2) performKnifeThrow();
    };
    const onWheel = () => { if (isLocked) toggleWeaponDraw(); };
    const onKeyDown = (e) => {
      if (!isLocked) return;
      keys[e.code] = true;
      if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
      if (e.code === "KeyF" && !e.repeat) {
        flashlightOn = !flashlightOn;
        fxAudio.click();
        updateBottomHUD();
        syncPose(true);
      }
      if ((e.code === "KeyQ" || e.code === "Digit1" || e.code === "Digit2") && !e.repeat) {
        // Note : sur AZERTY, KeyQ correspond à la touche physique A !
        toggleWeaponDraw();
      }
      if (e.code === "KeyE" && !e.repeat) handleInteract();
      if (e.code === "KeyC" && !e.repeat && myAlive) isCrouching = !isCrouching;
      if (e.code === "KeyX" && !e.repeat && myRole === "murderer" && myAlive) {
        dispatchAction({ type: "blackout" });
      }
    };
    const onKeyUp = (e) => { keys[e.code] = false; };
    const onCtxMenu = (e) => { if (isLocked) e.preventDefault(); };
    const onResize = () => {
      if (!hostEl.clientWidth || !hostEl.clientHeight) return;
      camera.aspect = hostEl.clientWidth / hostEl.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    };

    playBtn.addEventListener("click", () => { fxAudio.intro(); requestLock(); });
    renderer.domElement.addEventListener("click", () => { if (!isLocked && !matchEnded) requestLock(); });
    sensSlider.addEventListener("input", () => {
      sensitivity = parseFloat(sensSlider.value) || 1.3;
      localStorage.setItem("dplus_fps_sens", String(sensitivity));
    });
    root.querySelector("#mr-fs")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#mr-tb-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    ovReplay.addEventListener("click", startMatch);
    ovSetup.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));

    document.addEventListener("pointerlockchange", onLockChange);
    document.addEventListener("fullscreenchange", onResize);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("contextmenu", onCtxMenu);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    // --- BOUCLE 60 FPS ---
    let rafId = null, prevT = performance.now(), lastFootprintAt = 0, lastHudTick = 0;

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevT) / 1000);
      prevT = now;
      const sNow = serverNow();

      // Chronomètre manche
      if (latestState?.endsAt && !matchEnded) {
        const rem = Math.max(0, Math.ceil((latestState.endsAt - sNow) / 1000));
        const m = Math.floor(rem / 60), s = rem % 60;
        timerEl.textContent = `⏱️ ${m}:${String(s).padStart(2, "0")}`;
        timerEl.style.color = rem <= 30 ? "#ef4444" : "#ffb703";
        if (rem <= 0 && ctx.isHost()) {
          finishMatchOnHost(latestState.roster, "innocents", "Le temps est écoulé — les survivants s'échappent !");
        }
      }

      // Ambiance Blackout & lumières grésillantes
      const isBlackout = (latestState?.blackoutUntil || 0) > sNow;
      blackoutPill.classList.toggle("show", isBlackout);
      if (isBlackout) {
        roomLights.forEach((rl) => { rl.light.intensity = 0; rl.bulb.visible = false; });
        ambLight.intensity = myRole === "murderer" ? 0.55 : 0.05;
        ambLight.color.setHex(myRole === "murderer" ? 0x7f1d1d : 0x05070e);
        scene.fog.far = myRole === "murderer" ? 26 : 13;
      } else {
        roomLights.forEach((rl) => {
          rl.bulb.visible = true;
          rl.light.intensity = rl.flicker
            ? rl.baseInt * (0.72 + Math.sin(now * 0.02 + rl.light.position.x) * 0.25 + (Math.random() < 0.03 ? -0.5 : 0))
            : rl.baseInt;
        });
        ambLight.intensity = mapCfg.ambientInt;
        ambLight.color.setHex(mapCfg.ambientCol);
        scene.fog.far = mapCfg.fogFar;
      }

      // Aveuglement bavure
      blindOv.classList.toggle("show", Date.now() < blindUntil);

      // Déplacement joueur local
      const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      const str = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      let mx = -Math.sin(yaw) * fwd + Math.cos(yaw) * str;
      let mz = -Math.cos(yaw) * fwd - Math.sin(yaw) * str;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) { mx /= mLen; mz /= mLen; }

      const wantSprint = (keys.ShiftLeft || keys.ShiftRight) && mLen > 0 && !isCrouching && stamina > 5;
      if (wantSprint && myAlive) stamina = Math.max(0, stamina - 26 * dt);
      else stamina = Math.min(100, stamina + 18 * dt);
      stamFill.style.width = `${stamina}%`;

      const killerBoost = myRole === "murderer" ? (isBlackout ? 1.18 : 1.07) : 1.0;
      const baseSpd = !myAlive ? 7.5 : (isCrouching ? 2.9 : (wantSprint ? 6.8 : 4.7)) * killerBoost;
      if (keys.Space && onGround && myAlive) { vy = JUMP_VEL; onGround = false; isCrouching = false; }
      moveLocalPlayer(mx * baseSpd * dt, mz * baseSpd * dt, dt);

      const tgtEye = !myAlive ? 0 : (isCrouching ? EYE_CROUCH : EYE_STAND);
      curEye += (tgtEye - curEye) * Math.min(1, dt * 14);
      camera.position.set(pos.x, pos.y + curEye, pos.z);
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // Lampe torche & mains 1re personne
      flashlight.intensity = (flashlightOn && myAlive) ? 4.0 : 0;
      if (swingProg > 0) swingProg = Math.max(0, swingProg - dt * 3.8);
      if (gunRecoil > 0) gunRecoil = Math.max(0, gunRecoil - dt * 6);
      const relProg = myHasGun && weaponDrawn === "gun" && now < lastGunShotAt + GUN_RELOAD_MS
        ? 1 - (lastGunShotAt + GUN_RELOAD_MS - now) / GUN_RELOAD_MS : 0;
      fpRig.userData.flash.visible = now < gunFlashUntil;
      const walkBob = (myAlive && onGround && mLen > 0) ? Math.sin(now * 0.011) * 0.014 : 0;
      fpRig.userData.update(myAlive ? weaponDrawn : "none", flashlightOn && myAlive, swingProg, gunRecoil, relProg, walkBob);

      // Interaction [E] + auto-ramassage des indices si on marche dessus
      const near = findNearInteractable();
      if (near && isLocked && !matchEnded) {
        promptEl.classList.add("show");
        if (near.kind === "gun") promptEl.textContent = near.blocked ? "😵‍💫 Bavure récente (attends...)" : "🔫 [E] Ramasser le Revolver";
        else if (near.kind === "clue") promptEl.textContent = "🔍 [E] Collecter l'indice";
        else if (near.kind === "corpse") promptEl.textContent = "💀 [E] Inspecter le cadavre";
      } else {
        promptEl.classList.remove("show");
      }

      // Animation des indices & revolver tombé
      for (const cm of clueMeshes.values()) {
        if (!cm.visible) continue;
        cm.rotation.y += dt * 2.2;
        cm.position.y = 0.55 + Math.sin(now * 0.004 + cm.position.x) * 0.1;
      }
      if (droppedGunGroup.visible) dgMesh.rotation.y += dt * 2.6;

      // Simulation Bots + animation des suspects
      tickBotsOnHost(now, dt);

      let killerDist = Infinity;
      for (const [pid, sm] of suspectMeshes.entries()) {
        if (!sm.visible) continue;
        const prevX = sm.position.x, prevZ = sm.position.z;
        sm.position.lerp(sm.userData.targetPos, Math.min(1, dt * 11));
        let dYaw = sm.userData.targetYaw - sm.rotation.y;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        sm.rotation.y += dYaw * Math.min(1, dt * 12);

        const moved = Math.hypot(sm.position.x - prevX, sm.position.z - prevZ);
        if (moved > 0.01) {
          sm.userData.phase += dt * 10;
          const sw = Math.sin(sm.userData.phase) * 0.55;
          sm.userData.legL.rotation.x = sw;
          sm.userData.legR.rotation.x = -sw;
          sm.userData.armL.rotation.x = -sw * 0.6;
        } else {
          sm.userData.legL.rotation.x *= 0.85;
          sm.userData.legR.rotation.x *= 0.85;
        }

        const wd = sm.userData.weaponDrawn;
        sm.userData.heldKnife.visible = wd === "knife";
        sm.userData.heldGun.visible = wd === "gun";
        sm.userData.armR.rotation.x = wd !== "none" ? -1.15 : 0;
        sm.userData.torchDot.visible = Boolean(sm.userData.flashlightOn);
        sm.userData.thermalGlow.visible = isBlackout && myRole === "murderer";

        const distToMe = sm.position.distanceTo(pos);
        sm.userData.tag.visible = (!isBlackout || myRole === "murderer") && distToMe < 9.5;

        if (latestState?.roster?.[pid]?.role === "murderer") {
          killerDist = Math.min(killerDist, distToMe);
        }

        // Empreintes rouges visibles par le Tueur
        if (myRole === "murderer" && moved > 0.03 && now - lastFootprintAt > 420 && footprints.length < 36) {
          lastFootprintAt = now;
          const fp = new THREE.Mesh(
            new THREE.CircleGeometry(0.16, 8),
            new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.7 })
          );
          fp.rotation.x = -Math.PI / 2;
          fp.position.set(sm.position.x, 0.04, sm.position.z);
          scene.add(fp);
          footprints.push({ mesh: fp, life: 6.0 });
        }
      }

      for (let i = footprints.length - 1; i >= 0; i--) {
        footprints[i].life -= dt;
        footprints[i].mesh.material.opacity = Math.max(0, footprints[i].life / 8);
        if (footprints[i].life <= 0) {
          scene.remove(footprints[i].mesh);
          footprints.splice(i, 1);
        }
      }

      // Battement de cœur progressif quand le Tueur approche (Innocents & Shérif)
      if (myAlive && myRole !== "murderer" && killerDist < 12.5 && !matchEnded) {
        const prox = Math.max(0, Math.min(1, 1 - killerDist / 12.5));
        heartVig.style.opacity = String((prox * 0.78).toFixed(2));
        const beatInterval = 1150 - prox * 720;
        if (now - lastHeartbeatAt > beatInterval) {
          lastHeartbeatAt = now;
          fxAudio.heartbeat(prox);
        }
      } else {
        heartVig.style.opacity = "0";
      }

      // Mise à jour FX & couteaux lancés
      for (let i = activeFX.length - 1; i >= 0; i--) {
        const f = activeFX[i];
        f.life -= dt;
        if (f.type === "fade") {
          f.mesh.material.opacity = Math.max(0, f.life / f.maxLife);
        } else if (f.type === "part") {
          f.vel.y -= 14 * dt;
          f.mesh.position.addScaledVector(f.vel, dt);
          f.mesh.material.opacity = Math.max(0, f.life / f.maxLife);
        } else if (f.type === "knife") {
          f.mesh.position.addScaledVector(f.vel, dt);
          f.mesh.rotation.x += dt * 18;
          if (pointHitsWall(f.mesh.position.x, f.mesh.position.z, 0.14) || f.mesh.position.y < 0.1 || f.mesh.position.y > 4.4) {
            f.life = 0;
          } else if (f.isMine) {
            for (const [pid, sm] of suspectMeshes.entries()) {
              if (!sm.visible) continue;
              const bodyC = new THREE.Vector3(sm.position.x, 1.05, sm.position.z);
              if (f.mesh.position.distanceTo(bodyC) < 0.72) {
                f.life = 0;
                spawnBloodBurst(bodyC);
                fxAudio.killSting();
                dispatchAction({ type: "kill", targetId: pid, by: "knife" });
                emitVisualFX({ type: "blood", x: sm.position.x, z: sm.position.z });
                break;
              }
            }
          }
        }
        if (f.life <= 0) {
          scene.remove(f.mesh);
          activeFX.splice(i, 1);
        }
      }

      if (now - lastHudTick > 250) {
        lastHudTick = now;
        updateBottomHUD();
      }

      syncPose(false);
      renderer.render(scene, camera);
    }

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
        document.removeEventListener("contextmenu", onCtxMenu);
        window.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("resize", onResize);
        clearTimeout(toastTimer);
        renderer.dispose();
        scene.clear();
      }
    };
  }

  // =========================================================
  // LOBBY DE CONFIGURATION MURDER
  // =========================================================
  function renderSetup() {
    destroyEngine();
    const isHost = ctx.isHost();
    const nbHumans = Object.keys(ctx.getPlayers()).length;
    const nbBots = effectiveBotCount();
    const total = nbHumans + nbBots;
    const hof = Object.values(allRecords || {}).filter((r) => r && r.wins).sort((a, b) => (b.sortValue || 0) - (a.sortValue || 0));

    root.innerHTML = `
      <div class="card mr-card">
        <div class="mr-toolbar">
          <strong style="color:#ef4444;font-size:1.05rem;">🔪 MURDER 3D — PARANOÏA DANS LE NOIR</strong>
          <button type="button" id="mr-setup-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
        </div>

        <div class="mr-rules-grid">
          <div class="mr-role-box" style="--rc:#ef4444;">
            <strong>🔪 Le Tueur (1)</strong>
            Couteau dissimulable, lancer à distance, traces de pas rouges & Sabotage Blackout.
          </div>
          <div class="mr-role-box" style="--rc:#38bdf8;">
            <strong>🔫 Le Shérif (1)</strong>
            Possède un Revolver secret. Attention aux bavures : tuer un innocent lâche l'arme !
          </div>
          <div class="mr-role-box" style="--rc:#22c55e;">
            <strong>🔍 Les Innocents</strong>
            Écoute les battements de cœur, collecte 5 indices pour crafter un revolver & survis.
          </div>
        </div>

        ${isHost ? `
          <h3 style="color:#ffb703;">🗺️ 1. Choisis le lieu du crime</h3>
          <div class="mr-map-grid">
            ${Object.values(MAPS_META).map((m) => `
              <button type="button" class="mr-map-btn ${cfgMap === m.id ? "active" : ""}" data-map="${m.id}">
                <strong>${m.icon} ${m.name}</strong>
                <small>${m.desc}</small>
              </button>
            `).join("")}
          </div>

          <div class="mr-opt-grid">
            <div class="mr-opt-card">
              <strong style="font-size:0.84rem;color:#ffb703;">🤖 Bots IA (test solo ou renfort)</strong>
              <div class="mr-row">
                ${[0, 2, 4, 6].map((n) => `
                  <button type="button" class="mr-chip ${nbBots === n ? "active" : ""}" data-bots="${n}">${n === 0 ? "0 bot" : `+${n} bots`}</button>
                `).join("")}
              </div>
              <small style="color:#94a3b8;font-size:0.74rem;">Total dans la partie : <strong>${total} suspects</strong> (${nbHumans} humain${nbHumans > 1 ? "s" : ""} + ${nbBots} bot${nbBots > 1 ? "s" : ""})</small>
            </div>

            <div class="mr-opt-card">
              <strong style="font-size:0.84rem;color:#ffb703;">🎭 Identités & Durée</strong>
              <div class="mr-row">
                <button type="button" class="mr-chip ${!cfgAnon ? "active" : ""}" data-anon="0">👤 Avatars du Hub</button>
                <button type="button" class="mr-chip ${cfgAnon ? "active" : ""}" data-anon="1">🎭 Mode Anonyme GMod</button>
              </div>
              <div class="mr-row">
                ${[{ s: 150, l: "2m30" }, { s: 240, l: "4m00" }, { s: 360, l: "6m00" }].map((t) => `
                  <button type="button" class="mr-chip ${cfgDuration === t.s ? "active" : ""}" data-dur="${t.s}">⏱️ ${t.l}</button>
                `).join("")}
              </div>
            </div>
          </div>

          <button type="button" id="mr-launch" class="btn-primary" style="background:linear-gradient(135deg,#dc2626,#fb5607);" ${total < 2 ? "disabled" : ""}>
            ${total < 2 ? "AJOUTE AU MOINS 1 BOT OU UN 2ᵉ JOUEUR" : `🔪 LANCER MURDER — ${MAPS_META[cfgMap].name.toUpperCase()} (${total} SUSPECTS)`}
          </button>
        ` : `
          <div style="text-align:center;padding:18px 10px;">
            <p class="subtitle">En attente que l'hôte (👑) lance la traque...</p>
          </div>
        `}

        <div class="mr-hof">
          <strong style="color:#ef4444;font-size:0.9rem;">🏆 Palmarès Murder (Records All-Time)</strong>
          ${hof.length > 0 ? hof.slice(0, 8).map((r, i) => `
            <div class="mr-hof-row">
              <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong></span>
              <span style="color:#ffb703;font-weight:900;">${ctx.esc(r.scoreLabel || "")} • 🔪 ${r.kills || 0} élim.</span>
            </div>
          `).join("") : `<div style="font-size:0.8rem;color:#94a3b8;">Aucun survivant enregistré pour l'instant — à toi d'inaugurer le manoir !</div>`}
        </div>
      </div>
    `;

    root.querySelector("#mr-setup-fs")?.addEventListener("click", toggleFullscreen);
    if (isHost) {
      root.querySelectorAll("[data-map]").forEach((b) => b.addEventListener("click", () => { cfgMap = b.dataset.map; renderSetup(); }));
      root.querySelectorAll("[data-bots]").forEach((b) => b.addEventListener("click", () => { cfgBots = Number(b.dataset.bots); renderSetup(); }));
      root.querySelectorAll("[data-anon]").forEach((b) => b.addEventListener("click", () => { cfgAnon = b.dataset.anon === "1"; renderSetup(); }));
      root.querySelectorAll("[data-dur]").forEach((b) => b.addEventListener("click", () => { cfgDuration = Number(b.dataset.dur); renderSetup(); }));
      root.querySelector("#mr-launch")?.addEventListener("click", startMatch);
    }
  }

  if (ctx.listenRecords) {
    ctx.listenRecords("murder", (recs) => {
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
      startMurderEngine(data);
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
