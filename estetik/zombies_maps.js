import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- MÉTADONNÉES DES 3 CARTES ---
export const MAPS = {
  urbain: {
    id: "urbain",
    zombieTheme: "bunker",
    name: "Centre-Ville Maudit",
    icon: "🏙️",
    desc: "Rues de nuit, Café-Tabac à étages, Immeuble, Station-Service, Entrepôt & toits reliés par échelles.",
    sky: 0x090d1a,
    fog: 0x0d1324,
    fogNear: 18,
    fogFar: 68,
    ambientSky: 0x4b5c82,
    ambientGround: 0x111827,
    sunCol: 0xdbeafe,
    sunInt: 0.55
  },
  ferme: {
    id: "ferme",
    zombieTheme: "labo",
    name: "La Ferme Maudite",
    icon: "🚜",
    desc: "Maison de fermier, Grande Grange Rouge avec fenil, Moulin qui tourne, Tracteur & Silo Pack-a-Punch.",
    sky: 0x160f1d,
    fog: 0x1d1424,
    fogNear: 20,
    fogFar: 72,
    ambientSky: 0x7c5c6b,
    ambientGround: 0x1c140e,
    sunCol: 0xfed7aa,
    sunInt: 0.65
  },
  nore: {
    id: "nore",
    zombieTheme: "nore",
    name: "Montagne Noire (Pic de Nore)",
    icon: "🏔️",
    desc: "Refuge D+, sentier de la Croix de Prat, passerelle en bois, sapins & antenne géante du Pic de Nore.",
    sky: 0x071326,
    fog: 0x0e203b,
    fogNear: 20,
    fogFar: 76,
    ambientSky: 0x5c7aa3,
    ambientGround: 0x1e293b,
    sunCol: 0xe0f2fe,
    sunInt: 0.72
  }
};

// --- TEXTURES PROCÉDURALES ---
function makeCheckerTex(c1, c2, repeatX = 16, repeatY = 16, lineCol = "rgba(0,0,0,0.18)") {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = c1; g.fillRect(0, 0, 128, 128);
  g.fillStyle = c2; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
    g.fillRect((i * 47) % 128, (i * 89) % 128, 4, 4);
  }
  g.strokeStyle = lineCol; g.lineWidth = 2;
  g.strokeRect(1, 1, 126, 126);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBrickTex(base, mortar, repX = 3, repY = 2) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 128);
  for (let r = 0; r < 4; r++) {
    const off = (r % 2) * 32;
    for (let x = -32; x < 256; x += 64) {
      g.fillStyle = base;
      g.fillRect(x + off + 3, r * 32 + 3, 58, 26);
      g.fillStyle = (r + x) % 3 === 0 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.05)";
      g.fillRect(x + off + 3, r * 32 + 3, 58, 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWoodPlankTex(base = "#8b5a2b", line = "#543416", rep = 2) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = line; g.lineWidth = 3;
  for (let y = 0; y <= 128; y += 24) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rep, rep);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDoorTex(cost, label) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#1f2937"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#facc15";
  for (let i = -256; i < 512; i += 44) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 18, 0); g.lineTo(i - 62, 256); g.lineTo(i - 80, 256); g.fill();
  }
  g.fillStyle = "rgba(10, 14, 24, 0.9)";
  g.beginPath(); g.roundRect(16, 72, 224, 112, 14); g.fill();
  g.strokeStyle = "#facc15"; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 20px sans-serif"; g.textAlign = "center";
  g.fillText(label.slice(0, 18), 128, 108);
  g.fillStyle = "#facc15"; g.font = "900 30px sans-serif";
  g.fillText(`🔒 ${cost} PTS`, 128, 152);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignSprite(text, borderCol, bg = "rgba(10,14,26,0.92)", scaleX = 2.9) {
  const c = document.createElement("canvas");
  c.width = 360; c.height = 70;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(8, 8, 344, 54, 14); g.fill();
  g.strokeStyle = borderCol; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 20px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 180, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(scaleX, 0.56, 1);
  return sp;
}

// =========================================================
// CONSTRUCTEUR PRINCIPAL DE MAP 3D
// =========================================================
export function buildZombieMap(scene, mapId) {
  const mapCfg = MAPS[mapId] || MAPS.urbain;
  const colliders = [];
  const worldMeshes = [];
  const doorObjects = new Map();
  const barricadeObjects = new Map();
  const stations = [];
  const ladders = [];
  const navNodes = [];
  const animatedProps = [];

  // Matériaux communs
  const plankMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#a47148", "#5c3a1d", 1) });
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const lightMetalMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const ladderRailMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b, emissive: 0x78350f, emissiveIntensity: 0.25 });
  const ladderRungMat = new THREE.MeshLambertMaterial({ color: 0xfef08a });
  const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.55 });
  const leafDark = new THREE.MeshLambertMaterial({ color: 0x1e4d2b });
  const leafSnow = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x6b7280 });
  const redPaintMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });

  // --- HELPERS GÉOMÉTRIQUES ---
  function addBox(x, y, z, w, h, d, mat, opts = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    scene.add(m);
    if (opts.raycast !== false) worldMeshes.push(m);
    let col = null;
    if (opts.solid !== false) {
      col = {
        minX: x - w / 2, maxX: x + w / 2,
        minY: y, maxY: y + h,
        minZ: z - d / 2, maxZ: z + d / 2,
        active: true,
        playerOnly: Boolean(opts.playerOnly),
        isStep: Boolean(opts.isStep)
      };
      colliders.push(col);
    }
    return { mesh: m, col };
  }

  // Escalier fluide (marches <= 0.36m, jouable pour joueurs + zombies)
  function addStairs(x0, z0, y0, y1, dirX, dirZ, width, runLen, mat) {
    const steps = Math.max(4, Math.ceil((y1 - y0) / 0.36));
    const stepH = (y1 - y0) / steps;
    const stepD = runLen / steps;
    for (let i = 0; i < steps; i++) {
      const sy = y0 + (i + 1) * stepH;
      const cx = x0 + dirX * (i + 0.5) * stepD;
      const cz = z0 + dirZ * (i + 0.5) * stepD;
      const bw = Math.abs(dirX) > 0 ? stepD + 0.05 : width;
      const bd = Math.abs(dirZ) > 0 ? stepD + 0.05 : width;
      addBox(cx, y0, cz, bw, sy - y0, bd, mat, { isStep: true });
    }
  }

  // Échelle 3D interactive (grimpe fluide pour joueur + zombies)
  function addLadder(id, x, z, minY, maxY, faceX, faceZ, topX, topZ) {
    const h = maxY - minY;
    const g = new THREE.Group();
    const perpX = -faceZ, perpZ = faceX;
    // 2 montants latéraux
    [-0.36, 0.36].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.25, 0.08), ladderRailMat);
      rail.position.set(x + perpX * side, minY + h / 2, z + perpZ * side);
      g.add(rail);
    });
    // Barreaux tous les 0.42m
    const rungs = Math.floor(h / 0.42);
    for (let i = 1; i <= rungs; i++) {
      const rw = Math.abs(perpX) > 0 ? 0.72 : 0.07;
      const rd = Math.abs(perpZ) > 0 ? 0.72 : 0.07;
      const r = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.06, rd), ladderRungMat);
      r.position.set(x, minY + i * 0.42, z);
      g.add(r);
    }
    scene.add(g);
    ladders.push({ id, x, z, minY, maxY, faceX, faceZ, topX, topZ });
  }

  // Porte achetable (bloque le passage entre 2 zones jusqu'à paiement)
  function addDoor(id, name, cost, x, z, w, d, zoneToUnlock) {
    const mat = new THREE.MeshLambertMaterial({ map: makeDoorTex(cost, name) });
    const { mesh, col } = addBox(x, 0, z, w, 3.4, d, mat);
    doorObjects.set(id, {
      def: { id, name, cost, x, z, w, d, zone: zoneToUnlock },
      mesh,
      col
    });
  }

  // Barricade à 5 planches sur un mur périmétrique (sépare zone de spawn extérieure / zone jouable)
  // axis: "z" (mur orienté Est-Ouest, ouverture en X) ou "x" (mur Nord-Sud, ouverture en Z)
  // inwardSign: direction vers l'intérieur de la map (+1 ou -1)
  function addBarricade(id, x, z, axis, inwardSign, zone, entryNodeId, frameMat) {
    const openW = 2.6;
    const grp = new THREE.Group();
    const isZWall = axis === "z";

    // Muret bas (0.85m) + linteau haut (2.6..4.0m)
    if (isZWall) {
      addBox(x, 0, z, openW, 0.85, 0.65, frameMat);
      addBox(x, 2.65, z, openW, 1.35, 0.65, frameMat);
      // Bloqueur invisible joueur-uniquement pour empêcher les joueurs de sortir par la fenêtre
      colliders.push({
        minX: x - openW / 2, maxX: x + openW / 2, minY: 0.8, maxY: 2.7,
        minZ: z - 0.55, maxZ: z + 0.55, active: true, playerOnly: true
      });
    } else {
      addBox(x, 0, z, 0.65, 0.85, openW, frameMat);
      addBox(x, 2.65, z, 0.65, 1.35, openW, frameMat);
      colliders.push({
        minX: x - 0.55, maxX: x + 0.55, minY: 0.8, maxY: 2.7,
        minZ: z - openW / 2, maxZ: z + openW / 2, active: true, playerOnly: true
      });
    }

    // 5 planches de bois individuelles (arrachées 1 par 1 par les zombies, réparables avec [E])
    const plankMeshes = [];
    for (let i = 0; i < 5; i++) {
      const py = 1.05 + i * 0.34;
      const pw = isZWall ? openW + 0.15 : 0.12;
      const pd = isZWall ? 0.12 : openW + 0.15;
      const pm = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.22, pd), plankMat);
      pm.position.set(x, py, z);
      pm.rotation.z = isZWall ? ((i % 2 === 0 ? 1 : -1) * 0.05) : 0;
      pm.rotation.x = !isZWall ? ((i % 2 === 0 ? 1 : -1) * 0.05) : 0;
      grp.add(pm);
      plankMeshes.push(pm);
    }

    // Cadre lumineux discret pour repérer facilement la barricade de nuit
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.35), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    lamp.position.set(x + (isZWall ? 0 : inwardSign * 0.45), 2.75, z + (isZWall ? inwardSign * 0.45 : 0));
    grp.add(lamp);
    scene.add(grp);

    // Positions propres garanties sans obstacle pour le spawn -> arrachage -> escalade
    const outerPos = {
      x: isZWall ? x : x - inwardSign * 1.45,
      z: isZWall ? z - inwardSign * 1.45 : z
    };
    const spawnPos = {
      x: isZWall ? x : x - inwardSign * 5.2,
      z: isZWall ? z - inwardSign * 5.2 : z
    };
    const innerPos = {
      x: isZWall ? x : x + inwardSign * 1.75,
      z: isZWall ? z + inwardSign * 1.75 : z
    };

    barricadeObjects.set(id, {
      def: { id, x, z, axis, inwardSign, zone, entryNodeId, outerPos, spawnPos, innerPos },
      plankMeshes,
      setPlanks(count) {
        const c = Math.max(0, Math.min(5, Math.round(count)));
        plankMeshes.forEach((m, idx) => { m.visible = idx < c; });
      }
    });
  }

  // Station interactive (Boîte Mystère, Atouts, Munitions, Pack-a-Punch)
  function addStation(st) {
    stations.push(st);
    const g = new THREE.Group();
    g.position.set(st.x, st.y, st.z);
    const colHex = parseInt(st.color.replace("#", ""), 16);
    const isBox = st.type === "box";
    const isPap = st.type === "pap";

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isBox ? 2.3 : 1.25, isBox ? 0.92 : 2.25, isBox ? 1.05 : 1.05),
      new THREE.MeshLambertMaterial({ color: isBox ? 0x78350f : 0x1e293b })
    );
    body.position.y = isBox ? 0.46 : 1.12;
    g.add(body);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(isBox ? 2.4 : 1.32, 0.24, isBox ? 1.12 : 1.12),
      new THREE.MeshBasicMaterial({ color: colHex })
    );
    trim.position.y = isBox ? 0.94 : 2.22;
    g.add(trim);

    if (isBox || isPap) {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.42, 20, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 10;
      g.add(beam);
    }

    const sp = makeSignSprite(`${st.icon} ${st.name} (${st.cost})`, st.color);
    sp.position.y = isBox ? 2.0 : 3.0;
    g.add(sp);
    scene.add(g);

    const hw = isBox ? 1.2 : 0.68;
    colliders.push({
      minX: st.x - hw, maxX: st.x + hw, minY: st.y, maxY: st.y + 2.3,
      minZ: st.z - 0.6, maxZ: st.z + 0.6, active: true
    });
  }

  function addLamp(x, y, z, col = 0xffe4b5, intensity = 26, dist = 28) {
    const pt = new THREE.PointLight(col, intensity, dist, 1.5);
    pt.position.set(x, y, z);
    scene.add(pt);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, y, 6), darkMetalMat);
    pole.position.set(x, y / 2, z);
    scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: col }));
    bulb.position.set(x, y, z);
    scene.add(bulb);
  }

  function addPineTree(x, z, scale = 1.0, snowy = false) {
    addBox(x, 0, z, 0.55 * scale, 2.6 * scale, 0.55 * scale, trunkMat);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.1 * scale, 3.4 * scale, 7), leafDark);
    c1.position.set(x, 3.4 * scale, z); scene.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.5 * scale, 2.8 * scale, 7), leafDark);
    c2.position.set(x, 5.2 * scale, z); scene.add(c2);
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95 * scale, 1.5 * scale, 7), leafSnow);
      cap.position.set(x, 6.4 * scale, z); scene.add(cap);
    }
  }

  function addCar(x, z, rotY, bodyColor) {
    const g = new THREE.Group();
    const bm = new THREE.MeshLambertMaterial({ color: bodyColor });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 4.1), bm);
    base.position.y = 0.65;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 2.0), bm);
    cabin.position.set(0, 1.4, -0.15);
    const wMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    [[-0.95, 1.25], [0.95, 1.25], [-0.95, -1.25], [0.95, -1.25]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 10), wMat);
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.36, wz); g.add(w);
    });
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.2, 0.08), windowGlowMat);
    headL.position.set(-0.65, 0.75, 2.06);
    const headR = headL.clone(); headR.position.x = 0.65;
    g.add(base, cabin, headL, headR);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
    worldMeshes.push(base, cabin);
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    const hw = isRot ? 2.1 : 1.05;
    const hd = isRot ? 1.05 : 2.1;
    colliders.push({ minX: x - hw, maxX: x + hw, minY: 0, maxY: 1.7, minZ: z - hd, maxZ: z + hd, active: true });
  }

  // Enceinte de base en croix (4 zones : start + nord + ouest + est) + 6 emplacements de barricades périmétriques
  // Retourne les murs périmétriques bâtis proprement avec ouvertures exactes pour les 6 barricades & 3 portes !
  function buildFourZonePerimeter(wallMat, fenceMat, doorDefs, barDefs) {
    const H = 4.0;
    const addSegZ = (z, x1, x2, mat = wallMat) => {
      if (x2 - x1 < 0.2) return;
      addBox((x1 + x2) / 2, 0, z, x2 - x1, H, 0.65, mat);
    };
    const addSegX = (x, z1, z2, mat = wallMat) => {
      if (z2 - z1 < 0.2) return;
      addBox(x, 0, (z1 + z2) / 2, 0.65, H, z2 - z1, mat);
    };

    // Mur Sud (z = 20, X: -28..28) avec 2 barricades en x = -6 et x = 8
    addSegZ(20, -28, -7.3);
    addSegZ(20, -4.7, 6.7);
    addSegZ(20, 9.3, 28);

    // Mur Nord de l'aile Nord (z = -26, X: -14..14) avec 2 barricades en x = -6 et x = 8
    addSegZ(-26, -14, -7.3);
    addSegZ(-26, -4.7, 6.7);
    addSegZ(-26, 9.3, 14);
    // Côtés de l'aile Nord (x = -14 et x = 14, Z: -26..-10)
    addSegX(-14, -26, -10);
    addSegX(14, -26, -10);

    // Mur Nord des ailes Ouest & Est (z = -10, X: -28..-14 et 14..28)
    addSegZ(-10, -28, -14);
    addSegZ(-10, 14, 28);

    // Mur Ouest (x = -28, Z: -10..20) avec barricade en z = 5
    addSegX(-28, -10, 3.7);
    addSegX(-28, 6.3, 20);

    // Mur Est (x = 28, Z: -10..20) avec barricade en z = 5
    addSegX(28, -10, 3.7);
    addSegX(28, 6.3, 20);

    // Séparations internes avec ouvertures de 4m pour les 3 portes payantes
    // Porte 1 (Nord) : z = -10, ouverture X = 2..6
    addSegZ(-10, -14, 2, fenceMat);
    addSegZ(-10, 6, 14, fenceMat);
    // Porte 2 (Ouest) : x = -14, ouverture Z = 3..7
    addSegX(-14, -10, 3, fenceMat);
    addSegX(-14, 7, 20, fenceMat);
    // Porte 3 (Est) : x = 14, ouverture Z = 3..7
    addSegX(14, -10, 3, fenceMat);
    addSegX(14, 7, 20, fenceMat);

    doorDefs.forEach((d) => addDoor(d.id, d.name, d.cost, d.x, d.z, d.w, d.d, d.zone));
    barDefs.forEach((b) => addBarricade(b.id, b.x, b.z, b.axis, b.inwardSign, b.zone, b.entryNodeId, wallMat));
  }

  // Ajout d'un graphe de navigation de base commun aux 4 zones + nœuds verticaux par carte
  function pushNode(id, x, y, z, links, extra = {}) {
    navNodes.push({ id, x, y, z, links: [...links], ...extra });
  }
  function linkNodes(idA, idB, meta = {}) {
    const a = navNodes.find((n) => n.id === idA);
    const b = navNodes.find((n) => n.id === idB);
    if (!a || !b) return;
    if (!a.links.includes(idB)) a.links.push(idB);
    if (!b.links.includes(idA)) b.links.push(idA);
    if (meta.doorReq) {
      if (!a.edgeDoors) a.edgeDoors = {};
      if (!b.edgeDoors) b.edgeDoors = {};
      a.edgeDoors[idB] = meta.doorReq;
      b.edgeDoors[idA] = meta.doorReq;
    }
  }

  // Nœuds au sol communs (garantissent une navigation fluide entre toutes les zones & barricades)
  pushNode("s_center", 5, 0, 9, ["s_sw", "s_se", "s_ne", "s_w_gate", "s_e_gate", "s_n_gate"]);
  pushNode("s_sw", -6, 0, 16.5, ["s_center", "s_se", "s_w_side"]);
  pushNode("s_se", 8, 0, 16.5, ["s_center", "s_sw"]);
  pushNode("s_w_side", -11.5, 0, 10, ["s_sw", "s_w_gate"]);
  pushNode("s_ne", 8, 0, -5, ["s_center", "s_n_gate", "s_e_gate"]);
  pushNode("s_n_gate", 4, 0, -8.2, ["s_ne", "s_center"]);
  pushNode("s_w_gate", -12.2, 0, 5, ["s_w_side", "s_center"]);
  pushNode("s_e_gate", 12.2, 0, 5, ["s_center", "s_ne"]);

  // Aile Nord
  pushNode("n_gate", 4, 0, -11.8, ["n_mid", "n_ne"]);
  pushNode("n_mid", 4, 0, -18, ["n_gate", "n_nw", "n_ne"]);
  pushNode("n_nw", -6, 0, -23.5, ["n_mid"]);
  pushNode("n_ne", 8, 0, -23.5, ["n_mid", "n_gate"]);

  // Aile Ouest
  pushNode("w_gate", -15.8, 0, 5, ["w_mid", "w_s", "w_n"]);
  pushNode("w_mid", -24.5, 0, 5, ["w_gate", "w_s", "w_n"]);
  pushNode("w_s", -20, 0, 14, ["w_gate", "w_mid"]);
  pushNode("w_n", -20, 0, -4, ["w_gate", "w_mid"]);

  // Aile Est
  pushNode("e_gate", 15.8, 0, 5, ["e_mid", "e_s", "e_n"]);
  pushNode("e_mid", 24.5, 0, 5, ["e_gate", "e_s", "e_n"]);
  pushNode("e_s", 20, 0, 14, ["e_gate", "e_mid"]);
  pushNode("e_n", 20, 0, -4, ["e_gate", "e_mid"]);

  // =========================================================
  // MAP 1 : 🏙️ CENTRE-VILLE MAUDIT (URBAIN)
  // =========================================================
  if (mapCfg.id === "urbain") {
    const asphaltMat = new THREE.MeshLambertMaterial({ map: makeCheckerTex("#222731", "#1d222b", 26, 26) });
    const concreteMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#525866", "#373c47", 4, 2) });
    const brickMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#7c3f32", "#47251e", 3, 2) });
    const cafeWallMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#475569", "#283240", 3, 2) });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x334155 });

    // Sol goudronné + zone extérieure sombre
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), asphaltMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground); worldMeshes.push(ground);

    // Bandes blanches de passage piéton
    for (let i = -4; i <= 4; i += 2) {
      addBox(5, 0.01, 10 + i * 0.65, 3.6, 0.02, 0.45, whiteMat, { solid: false, raycast: false });
    }

    const doors = [
      { id: "door_n", name: "Boulevard Nord",    cost: 750,  x: 4,   z: -10, w: 4.0, d: 0.7, zone: "nord" },
      { id: "door_w", name: "Station-Service",   cost: 1000, x: -14, z: 5,   w: 0.7, d: 4.0, zone: "ouest" },
      { id: "door_e", name: "Garage Pack-a-Punch",cost: 1500, x: 14,  z: 5,   w: 0.7, d: 4.0, zone: "est" }
    ];
    const bars = [
      { id: "bar_1", x: -6,  z: 20,  axis: "z", inwardSign: -1, zone: "start", entryNodeId: "s_sw" },
      { id: "bar_2", x: 8,   z: 20,  axis: "z", inwardSign: -1, zone: "start", entryNodeId: "s_se" },
      { id: "bar_3", x: -6,  z: -26, axis: "z", inwardSign: 1,  zone: "nord",  entryNodeId: "n_nw" },
      { id: "bar_4", x: 8,   z: -26, axis: "z", inwardSign: 1,  zone: "nord",  entryNodeId: "n_ne" },
      { id: "bar_5", x: -28, z: 5,   axis: "x", inwardSign: 1,  zone: "ouest", entryNodeId: "w_mid" },
      { id: "bar_6", x: 28,  z: 5,   axis: "x", inwardSign: -1, zone: "est",   entryNodeId: "e_mid" }
    ];
    buildFourZonePerimeter(concreteMat, darkMetalMat, doors, bars);
    linkNodes("s_n_gate", "n_gate", { doorReq: "door_n" });
    linkNodes("s_w_gate", "w_gate", { doorReq: "door_w" });
    linkNodes("s_e_gate", "e_gate", { doorReq: "door_e" });

    // --- BÂTIMENT 1 (START) : CAFÉ-TABAC D+ (Intérieur + Escalier + Balcon 3.6m + Échelle vers Toit 6.8m) ---
    // RDC (X: -9..1, Z: -5..5) avec portes Sud (x=-4) et Est (z=0)
    addBox(-7.3, 0, 5, 3.4, 3.6, 0.45, cafeWallMat);
    addBox(-0.7, 0, 5, 3.4, 3.6, 0.45, cafeWallMat);
    addBox(-4, 2.7, 5, 3.2, 0.9, 0.45, cafeWallMat);
    addBox(-4, 0, -5, 10, 3.6, 0.45, cafeWallMat);
    addBox(-9, 0, 0, 0.45, 3.6, 10, cafeWallMat);
    addBox(1, 0, -3.3, 0.45, 3.6, 3.4, cafeWallMat);
    addBox(1, 0, 3.3, 0.45, 3.6, 3.4, cafeWallMat);
    addBox(1, 2.7, 0, 0.45, 0.9, 3.2, cafeWallMat);
    // Comptoir de bar intérieur
    addBox(-6.5, 0, -2.5, 3.4, 1.1, 0.9, plankMat);
    // Dalle 1er étage + grand balcon Sud/Est (y = 3.6)
    addBox(-3.5, 3.35, 0.5, 11.4, 0.35, 11.4, roofMat);
    // Garde-corps balcon (avec ouverture S-E pour sauter !)
    addBox(-9.0, 3.7, 0.5, 0.25, 0.95, 11.2, darkMetalMat);
    addBox(-3.5, 3.7, -5.0, 11.2, 0.95, 0.25, darkMetalMat);
    addBox(-5.8, 3.7, 6.0, 6.4, 0.95, 0.25, darkMetalMat);
    // Escalier extérieur côté Ouest (x = -10.5, z = 4.5 -> -2.5)
    addStairs(-10.5, 4.5, 0, 3.6, 0, -1, 2.2, 7.0, concreteMat);
    // Pièce haute + Toit-Terrasse accessible par Échelle #1 (y = 6.8)
    addBox(-4.5, 3.7, -1.5, 6.2, 3.0, 5.4, cafeWallMat);
    addBox(-4.5, 6.7, -1.5, 6.6, 0.3, 5.8, roofMat);
    addBox(-4.5, 7.0, -4.2, 6.4, 0.65, 0.25, concreteMat);
    const cafeSign = makeSignSprite("☕ CAFÉ-TABAC D+", "#f97316", "rgba(30,12,8,0.92)", 3.8);
    cafeSign.position.set(-4, 7.9, 1.5); scene.add(cafeSign);
    addLadder("lad_u_cafe", -1.2, -1.5, 3.65, 7.0, 1, 0, -2.4, -1.5);

    pushNode("u_cafe_in", -4, 0, 0, ["s_center", "s_sw"]);
    pushNode("u_cafe_st_bot", -10.5, 0, 5.5, ["s_w_side", "s_w_gate", "u_cafe_balc"]);
    pushNode("u_cafe_balc", -1.0, 3.7, 3.2, ["u_cafe_st_bot", "u_cafe_roof"]);
    pushNode("u_cafe_roof", -3.2, 7.0, -1.5, ["u_cafe_balc"]);

    // Voiture de police garée dans la rue principale
    addCar(8.5, 4.5, 0.2, 0x1d4ed8);

    // --- BÂTIMENT 2 (NORD) : IMMEUBLE EN BRIQUES (Intérieur + Escalier + Balcon 3.6m + Échelle vers Toit 6.8m) ---
    addBox(-7, 0, -22, 8.6, 3.6, 0.45, brickMat);
    addBox(-11.2, 0, -18, 0.45, 3.6, 8.0, brickMat);
    addBox(-2.8, 0, -20.5, 0.45, 3.6, 3.2, brickMat);
    addBox(-2.8, 0, -15.0, 0.45, 3.6, 2.2, brickMat);
    addBox(-7, 0, -14, 8.6, 3.6, 0.45, brickMat);
    addBox(-7, 3.35, -18, 9.2, 0.35, 8.8, roofMat);
    addBox(-7, 3.7, -22.2, 9.0, 0.9, 0.25, darkMetalMat);
    addStairs(-1.5, -13.2, 0, 3.6, 0, -1, 2.2, 6.2, concreteMat);
    addLadder("lad_u_imm", -7, -13.5, 0, 3.7, 0, 1, -7, -15.2);
    pushNode("u_imm_in", -7, 0, -18, ["n_mid"]);
    pushNode("u_imm_top", -6, 3.7, -18, ["n_mid", "u_imm_in"]);

    // --- BÂTIMENT 3 (OUEST) : STATION-SERVICE + TOIT ÉCHELLE ---
    addBox(-21, 0, -3, 7.0, 3.6, 4.4, cafeWallMat);
    addBox(-21, 3.6, 1.0, 8.4, 0.38, 12.6, redPaintMat); // Auvent station-service !
    addBox(-24.4, 0, 5.5, 0.5, 3.6, 0.5, whiteMat);
    addBox(-17.6, 0, 5.5, 0.5, 3.6, 0.5, whiteMat);
    // Pompes à essence
    addBox(-21, 0, 2.2, 1.2, 1.7, 0.8, redPaintMat);
    addBox(-21, 0, 5.5, 1.2, 1.7, 0.8, redPaintMat);
    addLadder("lad_u_gas", -17.1, 5.5, 0, 4.0, 1, 0, -18.5, 5.5);
    pushNode("u_gas_roof", -21, 4.0, 3, ["w_gate", "w_mid"]);

    // --- BÂTIMENT 4 (EST) : GARAGE / ENTREPÔT + MEZZANINE + TOIT PACK-A-PUNCH ---
    addBox(21.5, 0, -6.5, 9.5, 3.6, 0.45, concreteMat);
    addBox(26.1, 0, 0, 0.45, 3.6, 13.0, concreteMat);
    addBox(21.5, 0, 6.5, 9.5, 3.6, 0.45, concreteMat);
    // Mezzanine / toit walkable (y = 3.6) avec escalier + échelle
    addBox(21.5, 3.35, 0, 9.8, 0.35, 13.4, roofMat);
    addBox(26.2, 3.7, 0, 0.25, 0.9, 13.2, darkMetalMat);
    addStairs(16.0, 12.5, 0, 3.6, 0, -1, 2.4, 6.5, concreteMat);
    addLadder("lad_u_gar", 21.5, 6.9, 0, 3.7, 0, 1, 21.5, 5.0);
    addCar(20.5, 14.5, Math.PI / 2, 0xd97706);
    pushNode("u_gar_in", 21.5, 0, 0, ["e_gate", "e_n"]);
    pushNode("u_gar_top", 21.5, 3.7, 0, ["e_s", "u_gar_in"]);

    // Lampadaires urbains
    addLamp(5, 5.4, 12, 0xffe4b5, 30, 32);
    addLamp(-4, 5.4, -18, 0x93c5fd, 26, 28);
    addLamp(-20, 5.4, 10, 0xfef08a, 24, 26);
    addLamp(20, 5.4, 10, 0xfde68a, 28, 28);

    // 8 Stations
    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -7.5, y: 0,   z: 2.5,   color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 11.2, y: 0,   z: 14.5,  color: "#facc15", icon: "🎁" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 11.2, y: 0,   z: -21,   color: "#ef4444", icon: "❤️" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -7.5, y: 0,   z: -19,   color: "#f59e0b", icon: "📦" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -24.5,y: 0,   z: 15.5,  color: "#10b981", icon: "🔄" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -21,  y: 4.0, z: 0,     color: "#22c55e", icon: "⚡" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 24.2, y: 0,   z: -2.5,  color: "#f97316", icon: "🔥" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 21.5, y: 3.7, z: -2.5,  color: "#c084fc", icon: "✨" });
  }

  // =========================================================
  // MAP 2 : 🚜 LA FERME MAUDITE
  // =========================================================
  else if (mapCfg.id === "ferme") {
    const dirtMat = new THREE.MeshLambertMaterial({ map: makeCheckerTex("#5c4732", "#513e2b", 24, 24) });
    const barnRedMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#991b1b", "#5c0f0f", 2) });
    const houseStoneMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#9ca3af", "#6b7280", 3, 2) });
    const fenceMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#784c28", "#452811", 2) });
    const hayMat = new THREE.MeshLambertMaterial({ color: 0xd9a036 });
    const tileRoofMat = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), dirtMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground); worldMeshes.push(ground);

    const doors = [
      { id: "door_n", name: "Grande Grange Rouge", cost: 750,  x: 4,   z: -10, w: 4.0, d: 0.7, zone: "nord" },
      { id: "door_w", name: "Verger & Moulin",     cost: 1000, x: -14, z: 5,   w: 0.7, d: 4.0, zone: "ouest" },
      { id: "door_e", name: "Hangar & Silo PaP",   cost: 1500, x: 14,  z: 5,   w: 0.7, d: 4.0, zone: "est" }
    ];
    const bars = [
      { id: "bar_1", x: -6,  z: 20,  axis: "z", inwardSign: -1, zone: "start", entryNodeId: "s_sw" },
      { id: "bar_2", x: 8,   z: 20,  axis: "z", inwardSign: -1, zone: "start", entryNodeId: "s_se" },
      { id: "bar_3", x: -6,  z: -26, axis: "z", inwardSign: 1,  zone: "nord",  entryNodeId: "n_nw" },
      { id: "bar_4", x: 8,   z: -26, axis: "z", inwardSign: 1,  zone: "nord",  entryNodeId: "n_ne" },
      { id: "bar_5", x: -28, z: 5,   axis: "x", inwardSign: 1,  zone: "ouest", entryNodeId: "w_mid" },
      { id: "bar_6", x: 28,  z: 5,   axis: "x", inwardSign: -1, zone: "est",   entryNodeId: "e_mid" }
    ];
    buildFourZonePerimeter(fenceMat, plankMat, doors, bars);
    linkNodes("s_n_gate", "n_gate", { doorReq: "door_n" });
    linkNodes("s_w_gate", "w_gate", { doorReq: "door_w" });
    linkNodes("s_e_gate", "e_gate", { doorReq: "door_e" });

    // --- BÂTIMENT 1 (START) : MAISON DE FERMIER (Porche + Intérieur + Balcon 3.5m + Échelle Toit 6.5m) ---
    addBox(-4.5, 0, -5, 9.6, 3.5, 0.5, houseStoneMat);
    addBox(-9.2, 0, 0, 0.5, 3.5, 10, houseStoneMat);
    addBox(0.2, 0, -3.2, 0.5, 3.5, 3.6, houseStoneMat);
    addBox(0.2, 0, 3.2, 0.5, 3.5, 3.6, houseStoneMat);
    addBox(-7.4, 0, 5, 3.8, 3.5, 0.5, houseStoneMat);
    addBox(-1.6, 0, 5, 3.8, 3.5, 0.5, houseStoneMat);
    // Fenêtres chaleureuses
    addBox(0.48, 1.5, 3.2, 0.08, 1.1, 1.4, windowGlowMat, { solid: false, raycast: false });
    // Plancher 1er étage + balcon bois (y = 3.5)
    addBox(-4.2, 3.25, 0.5, 11.0, 0.35, 11.4, plankMat);
    addBox(-9.5, 3.6, 0.5, 0.25, 0.9, 11.0, fenceMat);
    addBox(-4.2, 3.6, -5.0, 10.8, 0.9, 0.25, fenceMat);
    // Toit mansardé walkable
    addBox(-5.2, 3.6, -1.5, 5.8, 2.7, 5.2, houseStoneMat);
    addBox(-5.2, 6.3, -1.5, 6.4, 0.35, 5.8, tileRoofMat);
    addStairs(-10.8, 4.5, 0, 3.5, 0, -1, 2.2, 6.8, plankMat);
    addLadder("lad_f_house", -2.1, -1.5, 3.55, 6.65, 1, 0, -3.5, -1.5);

    pushNode("f_house_in", -4.5, 0, 0, ["s_center", "s_sw"]);
    pushNode("f_house_st", -10.8, 0, 5.5, ["s_w_side", "s_w_gate", "f_house_balc"]);
    pushNode("f_house_balc", -1.2, 3.6, 3.5, ["f_house_st", "f_house_roof"]);
    pushNode("f_house_roof", -4.2, 6.65, -1.5, ["f_house_balc"]);

    // Bottes de paille dans la cour
    addBox(7.5, 0, 4.5, 2.2, 1.35, 1.6, hayMat);
    addBox(9.2, 0, 3.2, 1.6, 2.3, 1.6, hayMat);

    // --- BÂTIMENT 2 (NORD) : GRANDE GRANGE ROUGE + FENIL EN HAUTEUR ---
    addBox(-6.5, 0, -23, 10.2, 4.2, 0.5, barnRedMat);
    addBox(-11.4, 0, -18, 0.5, 4.2, 10.0, barnRedMat);
    addBox(-1.6, 0, -21.2, 0.5, 4.2, 3.8, barnRedMat);
    addBox(-1.6, 0, -14.8, 0.5, 4.2, 3.4, barnRedMat);
    addBox(-6.5, 0, -13, 10.2, 4.2, 0.5, barnRedMat);
    // Croix blanches typiques d'une grange
    addBox(-6.5, 2.1, -12.7, 3.2, 0.22, 0.08, whiteMat, { solid: false, raycast: false });
    // Fenil / balcon intérieur-extérieur (y = 3.6)
    addBox(-6.5, 3.35, -18, 10.6, 0.35, 10.6, plankMat);
    addBox(-6.5, 3.7, -23.1, 10.4, 0.9, 0.25, whiteMat);
    addStairs(-0.2, -12.5, 0, 3.6, 0, -1, 2.2, 6.5, plankMat);
    addLadder("lad_f_barn", -6.5, -12.6, 0, 3.7, 0, 1, -6.5, -14.5);
    addBox(-8.5, 0, -20.5, 1.8, 1.4, 1.8, hayMat);
    pushNode("f_barn_in", -6.5, 0, -18, ["n_mid"]);
    pushNode("f_barn_top", -6.5, 3.7, -18, ["n_mid", "f_barn_in"]);

    // --- ZONE 3 (OUEST) : VERGER & MOULIN À VENT ANIMÉ ---
    addBox(-22, 0, -4, 4.4, 7.2, 4.4, houseStoneMat);
    addBox(-22, 4.0, 0.2, 5.8, 0.35, 4.8, plankMat); // Terrasse du moulin (y=4.0)
    addLadder("lad_f_mill", -19.5, 2.6, 0, 4.35, 0, 1, -21, 1.2);
    // Pales du moulin en rotation !
    const blades = new THREE.Group();
    blades.position.set(-22, 6.2, -1.65);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 0.12), plankMat);
      arm.position.set(Math.sin(i * Math.PI / 2) * 1.8, Math.cos(i * Math.PI / 2) * 1.8, 0);
      arm.rotation.z = -i * Math.PI / 2;
      blades.add(arm);
    }
    scene.add(blades);
    animatedProps.push((dt) => { blades.rotation.z += dt * 0.65; });
    addPineTree(-25, 14, 0.95, false);
    addPineTree(-18, 16, 0.85, false);
    pushNode("f_mill_top", -21.5, 4.35, 1.0, ["w_gate", "w_mid"]);

    // --- ZONE 4 (EST) : HANGAR, TRACTEUR ROUGE & SILO PACK-A-PUNCH ---
    addCar(20.5, 12.5, 0.4, 0xdc2626); // Tracteur rouge !
    // Silo cylindrique géant + plateforme Pack-a-Punch (y = 3.8)
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 11, 16), lightMetalMat);
    silo.position.set(24.5, 5.5, -5.5); scene.add(silo); worldMeshes.push(silo);
    colliders.push({ minX: 21.9, maxX: 27.1, minY: 0, maxY: 11, minZ: -8.1, maxZ: -2.9, active: true });
    // Hangar ouvert avec toit walkable (y = 3.8)
    addBox(21, 3.5, 1.5, 9.2, 0.35, 10.6, tileRoofMat);
    addBox(16.8, 0, -3.2, 0.5, 3.5, 0.5, fenceMat);
    addBox(25.2, 0, -3.2, 0.5, 3.5, 0.5, fenceMat);
    addBox(16.8, 0, 6.2, 0.5, 3.5, 0.5, fenceMat);
    addBox(25.2, 0, 6.2, 0.5, 3.5, 0.5, fenceMat);
    addStairs(16.2, 11.5, 0, 3.8, 0, -1, 2.4, 6.0, plankMat);
    addLadder("lad_f_silo", 21, 7.0, 0, 3.85, 0, 1, 21, 5.2);
    pushNode("f_silo_top", 21, 3.85, 1.5, ["e_s", "e_mid"]);

    // Lanternes de ferme chaudes
    addLamp(5, 5.0, 11, 0xffd7a8, 30, 32);
    addLamp(-5, 5.0, -18, 0xfdba74, 28, 30);
    addLamp(-20, 5.0, 8, 0xfef08a, 24, 28);
    addLamp(20, 5.0, 8, 0xfdba74, 28, 28);

    // 8 Stations
    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -7.5, y: 0,    z: 2.5,   color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 11.2, y: 0,    z: 14.5,  color: "#facc15", icon: "🎁" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 11.2, y: 0,    z: -21,   color: "#ef4444", icon: "❤️" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -6.5, y: 3.7,  z: -21,   color: "#f59e0b", icon: "📦" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -24.5,y: 0,    z: 15.5,  color: "#10b981", icon: "🔄" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -22,  y: 4.35, z: 0.8,   color: "#22c55e", icon: "⚡" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 24.5, y: 0,    z: 15.5,  color: "#f97316", icon: "🔥" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 21,   y: 3.85, z: -1.5,  color: "#c084fc", icon: "✨" });
  }

  // =========================================================
  // MAP 3 : 🏔️ MONTAGNE NOIRE (PIC DE NORE & CROIX DE PRAT)
  // =========================================================
  else {
    const snowGroundMat = new THREE.MeshLambertMaterial({ map: makeCheckerTex("#cbd5e1", "#b8c7d9", 24, 24) });
    const chaletWoodMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#7c4a21", "#4b2b11", 2) });
    const slateRoofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const stoneWallMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#64748b", "#475569", 3, 2) });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(92, 92), snowGroundMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground); worldMeshes.push(ground);

    const doors = [
      { id: "door_n", name: "Bois & Passerelle",  cost: 750,  x: 4,   z: -10, w: 4.0, d: 0.7, zone: "nord" },
      { id: "door_w", name: "Croix de Prat",      cost: 1000, x: -14, z: 5,   w: 0.7, d: 4.0, zone: "ouest" },
      { id: "door_e", name: "Sommet Pic de Nore", cost: 1500, x: 14,  z: 5,   w: 0.7, d: 4.0, zone: "est" }
    ];
    const bars = [
      { id: "bar_1", x: -6,  z: 20,  axis: "z", inwardSign: -1, zone: "start", entryNodeId: "s_sw" },
      { id: "bar_2", x: 8,   z: 20,  axis: "z", inwardSign: -1, zone: "start", entryNodeId: "s_se" },
      { id: "bar_3", x: -6,  z: -26, axis: "z", inwardSign: 1,  zone: "nord",  entryNodeId: "n_nw" },
      { id: "bar_4", x: 8,   z: -26, axis: "z", inwardSign: 1,  zone: "nord",  entryNodeId: "n_ne" },
      { id: "bar_5", x: -28, z: 5,   axis: "x", inwardSign: 1,  zone: "ouest", entryNodeId: "w_mid" },
      { id: "bar_6", x: 28,  z: 5,   axis: "x", inwardSign: -1, zone: "est",   entryNodeId: "e_mid" }
    ];
    buildFourZonePerimeter(stoneWallMat, chaletWoodMat, doors, bars);
    linkNodes("s_n_gate", "n_gate", { doorReq: "door_n" });
    linkNodes("s_w_gate", "w_gate", { doorReq: "door_w" });
    linkNodes("s_e_gate", "e_gate", { doorReq: "door_e" });

    // --- BÂTIMENT 1 (START) : REFUGE DE MONTAGNE D+ (Cheminée + Balcon + Échelle Toit) ---
    addBox(-4.5, 0, -5, 9.6, 3.5, 0.5, chaletWoodMat);
    addBox(-9.2, 0, 0, 0.5, 3.5, 10, chaletWoodMat);
    addBox(0.2, 0, -3.2, 0.5, 3.5, 3.6, chaletWoodMat);
    addBox(0.2, 0, 3.2, 0.5, 3.5, 3.6, chaletWoodMat);
    addBox(-7.4, 0, 5, 3.8, 3.5, 0.5, chaletWoodMat);
    addBox(-1.6, 0, 5, 3.8, 3.5, 0.5, chaletWoodMat);
    // Cheminée rougeoyante à l'intérieur
    addBox(-8.2, 0, -3.4, 1.4, 3.4, 1.4, stoneWallMat);
    addBox(-7.4, 0.4, -3.4, 0.2, 0.9, 0.8, new THREE.MeshBasicMaterial({ color: 0xf97316 }), { solid: false, raycast: false });
    // Balcon panoramique (y = 3.5) + toit refuge (y = 6.5)
    addBox(-4.2, 3.25, 0.5, 11.2, 0.35, 11.4, chaletWoodMat);
    addBox(-9.5, 3.6, 0.5, 0.25, 0.9, 11.0, plankMat);
    addBox(-5.0, 3.6, -1.5, 5.6, 2.7, 5.2, chaletWoodMat);
    addBox(-5.0, 6.3, -1.5, 6.4, 0.35, 5.8, slateRoofMat);
    const refSign = makeSignSprite("🏔️ REFUGE D+ • 1211m", "#38bdf8", "rgba(10,20,38,0.92)", 3.8);
    refSign.position.set(-4.5, 7.6, 1.5); scene.add(refSign);
    addStairs(-10.8, 4.5, 0, 3.5, 0, -1, 2.2, 6.8, chaletWoodMat);
    addLadder("lad_n_ref", -1.9, -1.5, 3.55, 6.65, 1, 0, -3.3, -1.5);

    pushNode("n_ref_in", -4.5, 0, 0, ["s_center", "s_sw"]);
    pushNode("n_ref_st", -10.8, 0, 5.5, ["s_w_side", "s_w_gate", "n_ref_balc"]);
    pushNode("n_ref_balc", -1.0, 3.6, 3.5, ["n_ref_st", "n_ref_roof"]);
    pushNode("n_ref_roof", -4.0, 6.65, -1.5, ["n_ref_balc"]);

    // Sapins enneigés autour de la clairière
    addPineTree(10.5, -5.5, 1.15, true);
    addPineTree(-11, 16, 1.05, true);
    addPineTree(11, 17, 1.0, true);

    // --- ZONE 2 (NORD) : CABANE DE BÛCHERON + PASSERELLE DE MAZAMET ---
    addBox(-6.5, 0, -22, 8.0, 3.4, 0.45, chaletWoodMat);
    addBox(-10.4, 0, -18, 0.45, 3.4, 8.0, chaletWoodMat);
    addBox(-6.5, 0, -14, 8.0, 3.4, 0.45, chaletWoodMat);
    addBox(-6.5, 3.2, -18, 8.6, 0.35, 8.6, slateRoofMat);
    // Passerelle en bois suspendue traversant vers le piton rocheux Est !
    addBox(1.8, 3.2, -18, 8.2, 0.3, 2.4, plankMat);
    addBox(8.5, 0, -18, 5.6, 3.5, 6.4, rockMat); // Piton rocheux Est
    addStairs(-1.5, -13.0, 0, 3.55, 0, -1, 2.2, 6.2, chaletWoodMat);
    addLadder("lad_n_rock", 8.5, -14.6, 0, 3.55, 0, 1, 8.5, -16.5);
    addPineTree(-11.5, -24, 1.1, true);
    pushNode("n_cab_in", -6.5, 0, -18, ["n_mid"]);
    pushNode("n_pass_w", -4.5, 3.55, -18, ["n_mid", "n_pass_e"]);
    pushNode("n_pass_e", 8.5, 3.55, -18, ["n_pass_w", "n_ne"]);

    // --- ZONE 3 (OUEST) : LA CROIX DE PRAT (Butte rocheuse + Croix illuminée + Perchoir Échelle) ---
    addBox(-21, 0, -2, 8.6, 3.0, 8.6, rockMat); // Butte rocheuse Croix de Prat (y = 3.0)
    addStairs(-21, 8.2, 0, 3.0, 0, -1, 2.8, 5.8, stoneWallMat);
    // Grande Croix de Prat au sommet de la butte !
    addBox(-21, 3.0, -4.5, 0.55, 7.2, 0.55, lightMetalMat);
    addBox(-21, 7.6, -4.5, 3.8, 0.5, 0.5, lightMetalMat);
    const croixSign = makeSignSprite("✝️ CROIX DE PRAT", "#facc15", "rgba(15,23,42,0.9)", 3.2);
    croixSign.position.set(-21, 10.9, -4.5); scene.add(croixSign);
    // Perchoir rocheux haut via Échelle #2
    addBox(-25.5, 3.0, -4.5, 3.6, 2.4, 4.0, rockMat);
    addLadder("lad_n_croix", -23.5, -4.5, 3.0, 5.4, 1, 0, -25.2, -4.5);
    addPineTree(-17, 15, 1.1, true);
    addPineTree(-25, 15, 1.2, true);
    pushNode("n_croix_top", -21, 3.05, -1, ["w_gate", "w_mid", "n_croix_hi"]);
    pushNode("n_croix_hi", -25.2, 5.45, -4.5, ["n_croix_top"]);

    // --- ZONE 4 (EST) : SOMMET DU PIC DE NORE & TOUR RELAIS GÉANTE ---
    addBox(21.5, 0, -1, 9.6, 3.6, 10.6, rockMat); // Plateau sommital (y = 3.6)
    addStairs(21.5, 10.5, 0, 3.6, 0, -1, 2.8, 6.2, stoneWallMat);
    // Tour relais rouge & blanche du Pic de Nore (24m de haut + balise clignotante !)
    for (let s = 0; s < 6; s++) {
      const colMat = s % 2 === 0 ? redPaintMat : whiteMat;
      const rBot = 1.6 - s * 0.22;
      const rTop = 1.6 - (s + 1) * 0.22;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.25, rTop), rBot, 3.6, 8), colMat);
      seg.position.set(22.5, 3.6 + s * 3.6 + 1.8, -4.2);
      scene.add(seg);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff0033 }));
    beacon.position.set(22.5, 25.4, -4.2);
    scene.add(beacon);
    let beaconT = 0;
    animatedProps.push((dt) => {
      beaconT += dt * 4.5;
      beacon.visible = Math.sin(beaconT) > -0.2;
    });
    // Plateforme d'observation sur la tour via Échelle #4 (y = 6.8)
    addBox(22.5, 6.5, -4.2, 4.6, 0.3, 4.6, darkMetalMat);
    addLadder("lad_n_pic", 22.5, -1.7, 3.6, 6.8, 0, 1, 22.5, -3.2);
    const picSign = makeSignSprite("📡 PIC DE NORE", "#ef4444", "rgba(35,8,12,0.92)", 3.2);
    picSign.position.set(22.5, 9.5, -4.2); scene.add(picSign);
    pushNode("n_pic_top", 21.5, 3.65, 1.0, ["e_s", "e_mid", "n_pic_deck"]);
    pushNode("n_pic_deck", 22.5, 6.85, -3.2, ["n_pic_top"]);

    // Éclairages montagnards
    addLamp(5, 5.2, 11, 0xffe4b5, 30, 32);
    addLamp(-4, 5.2, -18, 0xbae6fd, 28, 30);
    addLamp(-21, 7.0, 2, 0xfef08a, 30, 32);
    addLamp(21.5, 7.6, 2, 0xe0f2fe, 32, 34);

    // 8 Stations
    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -7.5, y: 0,    z: 2.5,   color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 11.2, y: 0,    z: 14.5,  color: "#facc15", icon: "🎁" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 8.5,  y: 3.55, z: -18.5, color: "#ef4444", icon: "❤️" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -6.5, y: 0,    z: -19,   color: "#f59e0b", icon: "📦" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -24.5,y: 0,    z: 15.5,  color: "#10b981", icon: "🔄" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -21,  y: 3.05, z: -1.8,  color: "#22c55e", icon: "⚡" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 24.5, y: 0,    z: 15.5,  color: "#f97316", icon: "🔥" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 19.2, y: 3.65, z: -2.2,  color: "#c084fc", icon: "✨" });
  }

  // Décor extérieur autour des 6 cours de spawn (sapins / rochers / murets pour l'ambiance hors-map)
  [[-6, 29], [8, 29], [-6, -35], [8, -35], [-36, 5], [36, 5]].forEach(([sx, sz]) => {
    addPineTree(sx + 4.2, sz + 1.5, 1.15, mapCfg.id === "nore");
    addPineTree(sx - 4.2, sz - 1.5, 1.05, mapCfg.id === "nore");
  });

  const playerSpawns = [
    { x: 5.0, y: 0, z: 12.0, yaw: 0 },
    { x: 2.5, y: 0, z: 12.0, yaw: 0 },
    { x: 7.5, y: 0, z: 12.0, yaw: 0 },
    { x: 5.0, y: 0, z: 9.0,  yaw: 0 },
    { x: 2.5, y: 0, z: 9.0,  yaw: 0 },
    { x: 7.5, y: 0, z: 9.0,  yaw: 0 }
  ];

  return {
    mapCfg,
    mapBounds: { minX: -27.2, maxX: 27.2, minZ: -25.2, maxZ: 19.2 },
    playerSpawns,
    colliders,
    worldMeshes,
    doorObjects,
    barricadeObjects,
    stations,
    ladders,
    navNodes,
    animatedProps
  };
}
