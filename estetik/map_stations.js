import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

function makeLogoTex(bg, border, title, sub, accent) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = bg; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = border; g.lineWidth = 8;
  g.strokeRect(6, 6, 244, 116);
  g.fillStyle = accent;
  g.font = "900 34px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(title, 128, 46);
  g.fillStyle = "#f8fafc";
  g.font = "800 20px 'Segoe UI', sans-serif";
  g.fillText(sub, 128, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildStationVisual(st, { onTerrain, mats, worldMeshes, animatedProps }) {
  const g = new THREE.Group();
  const colHex = parseInt((st.color || "#facc15").replace("#", ""), 16);
  const accentMat = new THREE.MeshBasicMaterial({ color: colHex });
  const darkMat = mats.darkMetalMat;
  const chromeMat = mats.galvaSteelMat;
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe, transparent: true, opacity: 0.22, depthWrite: false
  });
  const whiteGlow = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  const addM = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };

  // --- 1. PACK-A-PUNCH : FORGE COSMIQUE À DOUBLE HALO ---
  if (st.type === "pap") {
    if (onTerrain) addM(new THREE.BoxGeometry(2.15, 1.3, 1.45), darkMat, 0, -0.64, 0);
    else addM(new THREE.BoxGeometry(2.05, 0.12, 1.38), darkMat, 0, 0.06, 0);

    const chassisMat = new THREE.MeshLambertMaterial({ color: 0x160b24 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const pinkGlow = new THREE.MeshBasicMaterial({ color: 0xff2a6d });

    // Socle massif + 2 piliers latéraux blindés + arche supérieure
    const base = addM(new THREE.BoxGeometry(1.92, 0.96, 1.24), chassisMat, 0, 0.48, 0);
    worldMeshes.push(base);
    addM(new THREE.BoxGeometry(0.42, 1.65, 1.18), chassisMat, -0.74, 1.68, 0);
    addM(new THREE.BoxGeometry(0.42, 1.65, 1.18), chassisMat, 0.74, 1.68, 0);
    addM(new THREE.BoxGeometry(1.96, 0.44, 1.26), chassisMat, 0, 2.66, 0);
    addM(new THREE.BoxGeometry(1.12, 1.38, 0.42), darkMat, 0, 1.68, -0.36);

    // Tablette d'insertion d'arme + fente lumineuse
    addM(new THREE.BoxGeometry(1.12, 0.14, 0.72), chromeMat, 0, 1.02, 0.24);
    addM(new THREE.BoxGeometry(0.92, 0.06, 0.48), cyanGlow, 0, 1.10, 0.24);

    // Tubes énergétiques sur les piliers
    [-0.74, 0.74].forEach((px, idx) => {
      addM(new THREE.CylinderGeometry(0.065, 0.065, 1.45, 8), idx === 0 ? cyanGlow : pinkGlow, px, 1.68, 0.56);
      addM(new THREE.BoxGeometry(0.48, 0.12, 1.24), accentMat, px, 1.12, 0);
      addM(new THREE.BoxGeometry(0.48, 0.12, 1.24), accentMat, px, 2.34, 0);
    });

    // Enseigne frontale Pack-a-Punch
    const papFace = new THREE.MeshBasicMaterial({
      map: makeLogoTex("#1e0a36", "#c084fc", "PACK-A-PUNCH", "TIERS I • II • III", "#facc15")
    });
    addM(new THREE.PlaneGeometry(1.72, 0.36), papFace, 0, 2.66, 0.64);
    addM(new THREE.PlaneGeometry(1.72, 0.36), papFace, 0, 2.66, -0.64, 0, Math.PI, 0);

    // Noyau cosmique + double anneau rotatif dans la chambre ouverte
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 1.68, 0.18);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.026, 6, 18), cyanGlow);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.022, 6, 18), pinkGlow);
    ringB.rotation.x = Math.PI / 3;
    coreGroup.add(core, ringA, ringB);
    g.add(coreGroup);

    // Couronne sommitale + pilier lumineux dans le ciel
    const crownRing = addM(new THREE.TorusGeometry(0.48, 0.04, 6, 16), goldMat, 0, 3.06, 0, Math.PI / 2, 0, 0);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.44, 28, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    beam.position.y = 14.5;
    g.add(beam);

    animatedProps.push((dt) => {
      core.rotation.y += dt * 2.6;
      core.rotation.x += dt * 1.4;
      ringA.rotation.z += dt * 2.1;
      ringA.rotation.y += dt * 1.2;
      ringB.rotation.x += dt * 2.4;
      ringB.rotation.z -= dt * 1.5;
      crownRing.rotation.z += dt * 1.1;
    });

    return { group: g, colH: 2.90, signY: 3.65, hw: 0.98, hd: 0.66 };
  }

  // --- 2. CAISSE MUNITIONS : DÉPÔT MILITAIRE ENTROUVERT ---
  if (st.type === "ammo") {
    if (onTerrain) addM(new THREE.BoxGeometry(1.85, 1.3, 1.28), darkMat, 0, -0.64, 0);
    else addM(new THREE.BoxGeometry(1.75, 0.10, 1.18), darkMat, 0, 0.05, 0);

    const oliveMat = new THREE.MeshLambertMaterial({ color: 0x365314 });
    const oliveDark = new THREE.MeshLambertMaterial({ color: 0x1a2e05 });
    const brassMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const copperMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

    // Caisse principale blindée
    const crate = addM(new THREE.BoxGeometry(1.56, 0.90, 1.02), oliveMat, 0, 0.45, 0);
    worldMeshes.push(crate);

    // Renforts d'angles + bande jaune
    [-0.75, 0.75].forEach((cx) => {
      addM(new THREE.BoxGeometry(0.10, 0.94, 1.06), darkMat, cx, 0.47, 0);
    });
    addM(new THREE.BoxGeometry(1.60, 0.14, 1.06), accentMat, 0, 0.72, 0);

    // Couvercle entrouvert sur charnière arrière
    const lid = addM(new THREE.BoxGeometry(1.60, 0.12, 1.04), oliveDark, 0, 1.18, -0.26, -0.58, 0, 0);
    lid.userData.isLid = true;

    // Obus & chargeurs bien visibles dans la caisse entrouverte
    for (let i = -3; i <= 3; i++) {
      addM(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 6), brassMat, i * 0.18, 0.96, 0.12);
      addM(new THREE.ConeGeometry(0.055, 0.12, 6), copperMat, i * 0.18, 1.19, 0.12);
    }

    // Bande de cartouches qui pend sur l'avant
    for (let i = -2; i <= 2; i++) {
      addM(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 6), brassMat, i * 0.12, 0.48, 0.54, 0, 0, Math.PI / 2);
    }

    // Gyrophare ambre sur le coin droit
    const beacon = addM(new THREE.SphereGeometry(0.11, 8, 8), accentMat, 0.68, 0.98, 0.42);
    let bt = 0;
    animatedProps.push((dt) => {
      bt += dt * 5;
      beacon.scale.setScalar(0.88 + Math.sin(bt) * 0.18);
    });

    return { group: g, colH: 1.35, signY: 2.25, hw: 0.85, hd: 0.58 };
  }

  // --- 3. DISTRIBUTEURS D'ATOUTS UNIQUES (5 SILHOUETTES DISTINCTES) ---
  if (onTerrain) addM(new THREE.BoxGeometry(1.58, 1.3, 1.32), darkMat, 0, -0.64, 0);
  else addM(new THREE.BoxGeometry(1.48, 0.10, 1.24), darkMat, 0, 0.05, 0);

  const perk = st.perk || "jugg";

  if (perk === "jugg") {
    // ❤️ MASTODONTE : Blindé rouge/blanc à épaulières + bouclier cœur + dôme
    const redBody = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
    const whiteTrim = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });

    const body = addM(new THREE.BoxGeometry(1.30, 2.15, 1.06), redBody, 0, 1.08, 0);
    worldMeshes.push(body);

    // Épaulières blindées latérales + plaques blanches
    [-0.70, 0.70].forEach((sx) => {
      addM(new THREE.BoxGeometry(0.14, 1.45, 0.96), whiteTrim, sx, 1.15, 0);
      addM(new THREE.BoxGeometry(0.18, 0.24, 1.02), darkMat, sx, 1.92, 0);
    });

    // Fronton rétro + enseigne
    const logoMat = new THREE.MeshBasicMaterial({
      map: makeLogoTex("#7f1d1d", "#f8fafc", "MASTODONTE", "ARMURE 250 HP", "#facc15")
    });
    addM(new THREE.PlaneGeometry(1.12, 0.46), logoMat, 0, 1.82, 0.55);
    addM(new THREE.PlaneGeometry(1.12, 0.46), logoMat, 0, 1.82, -0.55, 0, Math.PI, 0);

    // Vitrine blindée avec bouteilles rouges à l'intérieur
    addM(new THREE.BoxGeometry(0.94, 0.72, 0.12), darkMat, 0, 1.12, 0.50);
    for (let i = -1; i <= 1; i++) {
      addM(new THREE.CylinderGeometry(0.08, 0.09, 0.40, 8), accentMat, i * 0.25, 1.06, 0.54);
      addM(new THREE.CylinderGeometry(0.035, 0.05, 0.14, 6), whiteGlow, i * 0.25, 1.32, 0.54);
    }
    addM(new THREE.PlaneGeometry(0.92, 0.70), glassMat, 0, 1.12, 0.60);

    // Trappe de distribution + dôme sommitale lumineux
    addM(new THREE.BoxGeometry(0.84, 0.36, 0.12), darkMat, 0, 0.42, 0.52);
    addM(new THREE.CylinderGeometry(0.56, 0.66, 0.26, 10), whiteTrim, 0, 2.28, 0);
    const dome = addM(new THREE.SphereGeometry(0.24, 10, 8), accentMat, 0, 2.48, 0);
    let jt = 0;
    animatedProps.push((dt) => {
      jt += dt * 3.5;
      dome.scale.setScalar(0.92 + Math.sin(jt) * 0.10);
    });

    return { group: g, colH: 2.55, signY: 3.35, hw: 0.76, hd: 0.58 };
  }

  if (perk === "revive") {
    // 💙 QUICK REVIVE : Borne médicale cyan/blanche + croix rotative + seringues
    const cyanBody = new THREE.MeshLambertMaterial({ color: 0x0369a1 });
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });

    const body = addM(new THREE.BoxGeometry(1.22, 2.10, 1.02), cyanBody, 0, 1.05, 0);
    worldMeshes.push(body);

    // Façade blanche médicale + bandeau bleu
    addM(new THREE.BoxGeometry(1.06, 1.92, 0.08), whiteMat, 0, 1.05, 0.50);
    const logoMat = new THREE.MeshBasicMaterial({
      map: makeLogoTex("#082f49", "#38bdf8", "QUICK REVIVE", "SOIN & AUTO-REV", "#7dd3fc")
    });
    addM(new THREE.PlaneGeometry(0.98, 0.44), logoMat, 0, 1.76, 0.56);
    addM(new THREE.PlaneGeometry(0.98, 0.44), logoMat, 0, 1.76, -0.53, 0, Math.PI, 0);

    // Vitrine de seringues/fioles cyan
    addM(new THREE.BoxGeometry(0.88, 0.68, 0.10), darkMat, 0, 1.08, 0.52);
    for (let i = -1; i <= 1; i++) {
      addM(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 8), accentMat, i * 0.24, 1.06, 0.56);
      addM(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 6), chromeMat, i * 0.24, 1.30, 0.56);
    }
    addM(new THREE.PlaneGeometry(0.86, 0.66), glassMat, 0, 1.08, 0.62);

    // Palettes de défibrillateur sur les côtés
    [-0.65, 0.65].forEach((sx) => {
      addM(new THREE.BoxGeometry(0.10, 0.32, 0.26), darkMat, sx, 1.22, 0.10);
      addM(new THREE.BoxGeometry(0.12, 0.20, 0.18), accentMat, sx, 1.22, 0.10);
    });

    // Croix médicale 3D qui tourne au sommet !
    const crossGroup = new THREE.Group();
    crossGroup.position.set(0, 2.48, 0);
    crossGroup.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.14), accentMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.14), accentMat)
    );
    g.add(crossGroup);
    addM(new THREE.CylinderGeometry(0.14, 0.22, 0.16, 8), whiteMat, 0, 2.16, 0);
    animatedProps.push((dt) => { crossGroup.rotation.y += dt * 1.8; });

    return { group: g, colH: 2.65, signY: 3.35, hw: 0.70, hd: 0.58 };
  }

  if (perk === "stamina") {
    // ⚡ ENDURANCE D+ : Borne Trail carbone & néon vert avec rack de gels aux glucides !
    const carbonMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const trailGreen = new THREE.MeshLambertMaterial({ color: 0x15803d });

    const body = addM(new THREE.BoxGeometry(1.24, 2.12, 1.00), carbonMat, 0, 1.06, 0);
    worldMeshes.push(body);

    // Flancs verts fluo + bandes néon
    [-0.63, 0.63].forEach((sx) => {
      addM(new THREE.BoxGeometry(0.08, 2.02, 0.90), trailGreen, sx, 1.06, 0);
      addM(new THREE.BoxGeometry(0.10, 1.72, 0.12), accentMat, sx, 1.06, 0.34);
    });

    const logoMat = new THREE.MeshBasicMaterial({
      map: makeLogoTex("#052e16", "#22c55e", "ENDURANCE D+", "GEL GLUCIDES +32%", "#facc15")
    });
    addM(new THREE.PlaneGeometry(1.08, 0.44), logoMat, 0, 1.80, 0.52);
    addM(new THREE.PlaneGeometry(1.08, 0.44), logoMat, 0, 1.80, -0.52, 0, Math.PI, 0);

    // Vitrine remplie de sachets de gels énergétiques + flasques souples de trail
    addM(new THREE.BoxGeometry(0.94, 0.80, 0.10), darkMat, 0, 1.06, 0.48);
    const gelCols = [0x22c55e, 0xfacc15, 0x38bdf8, 0x4ade80];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const gm = new THREE.MeshBasicMaterial({ color: gelCols[(col + row) % gelCols.length] });
        addM(new THREE.BoxGeometry(0.15, 0.26, 0.08), gm, -0.30 + col * 0.20, 0.88 + row * 0.34, 0.53);
        addM(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 6), whiteGlow, -0.30 + col * 0.20, 1.03 + row * 0.34, 0.53);
      }
    }
    addM(new THREE.PlaneGeometry(0.92, 0.78), glassMat, 0, 1.06, 0.58);

    // Aileron de toit aérodynamique + éclair rotatif
    addM(new THREE.BoxGeometry(1.36, 0.12, 1.12), trailGreen, 0, 2.20, -0.04, -0.14, 0, 0);
    const bolt = addM(new THREE.OctahedronGeometry(0.24, 0), goldMat, 0, 2.52, 0);
    bolt.scale.set(0.65, 1.35, 0.45);
    animatedProps.push((dt) => { bolt.rotation.y += dt * 2.5; });

    return { group: g, colH: 2.65, signY: 3.35, hw: 0.72, hd: 0.58 };
  }

  if (perk === "speed") {
    // 🔄 RECHARGE RAPIDE : Borne émeraude & chrome avec double bobine rotative
    const emMat = new THREE.MeshLambertMaterial({ color: 0x047857 });
    const body = addM(new THREE.BoxGeometry(1.24, 2.12, 1.02), emMat, 0, 1.06, 0);
    worldMeshes.push(body);

    const logoMat = new THREE.MeshBasicMaterial({
      map: makeLogoTex("#022c22", "#10b981", "RECHARGE x2", "SPEED COLA AD+", "#6ee7b7")
    });
    addM(new THREE.PlaneGeometry(1.08, 0.44), logoMat, 0, 1.80, 0.53);
    addM(new THREE.PlaneGeometry(1.08, 0.44), logoMat, 0, 1.80, -0.53, 0, Math.PI, 0);

    // Vitrine de canettes émeraude + chevrons lumineux
    addM(new THREE.BoxGeometry(0.94, 0.74, 0.10), darkMat, 0, 1.08, 0.49);
    for (let i = -1; i <= 1; i++) {
      addM(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 8), accentMat, i * 0.26, 1.06, 0.54);
      addM(new THREE.CylinderGeometry(0.086, 0.086, 0.04, 8), chromeMat, i * 0.26, 1.24, 0.54);
    }
    addM(new THREE.PlaneGeometry(0.92, 0.72), glassMat, 0, 1.08, 0.59);

    // Twin engrenages / tambours rapides qui tournent au sommet
    const gearL = addM(new THREE.TorusGeometry(0.22, 0.055, 6, 8), accentMat, -0.26, 2.38, 0);
    const gearR = addM(new THREE.TorusGeometry(0.22, 0.055, 6, 8), whiteGlow, 0.26, 2.38, 0);
    addM(new THREE.BoxGeometry(1.32, 0.14, 1.08), chromeMat, 0, 2.16, 0);
    animatedProps.push((dt) => {
      gearL.rotation.z += dt * 3.8;
      gearR.rotation.z -= dt * 3.8;
    });

    return { group: g, colH: 2.60, signY: 3.35, hw: 0.70, hd: 0.58 };
  }

  // 🔥 DÉGÂTS x2 (DOUBLE TAP) & fallback : Industriel orange/laiton + tuyaux minigun + double obus
  const orangeBody = new THREE.MeshLambertMaterial({ color: 0xc2410c });
  const body = addM(new THREE.BoxGeometry(1.26, 2.12, 1.02), orangeBody, 0, 1.06, 0);
  worldMeshes.push(body);

  const logoMat = new THREE.MeshBasicMaterial({
    map: makeLogoTex("#431407", "#f97316", "DÉGÂTS +40%", "DOUBLE TAP II", "#facc15")
  });
  addM(new THREE.PlaneGeometry(1.10, 0.44), logoMat, 0, 1.80, 0.53);
  addM(new THREE.PlaneGeometry(1.10, 0.44), logoMat, 0, 1.80, -0.53, 0, Math.PI, 0);

  // Double obus géant en façade
  addM(new THREE.BoxGeometry(0.94, 0.74, 0.10), darkMat, 0, 1.08, 0.49);
  [-0.20, 0.20].forEach((bx) => {
    addM(new THREE.CylinderGeometry(0.095, 0.095, 0.42, 8), goldMat, bx, 1.02, 0.55);
    addM(new THREE.ConeGeometry(0.095, 0.18, 8), accentMat, bx, 1.32, 0.55);
  });
  addM(new THREE.PlaneGeometry(0.92, 0.72), glassMat, 0, 1.08, 0.60);

  // Tuyaux/canons décoratifs latéraux + double anneau rotatif au sommet
  [-0.68, 0.68].forEach((sx) => {
    addM(new THREE.CylinderGeometry(0.055, 0.055, 1.65, 6), darkMat, sx, 1.10, -0.15);
    addM(new THREE.CylinderGeometry(0.055, 0.055, 1.65, 6), chromeMat, sx, 1.10, 0.15);
  });
  addM(new THREE.BoxGeometry(1.34, 0.16, 1.08), darkMat, 0, 2.18, 0);
  const crest = new THREE.Group();
  crest.position.set(0, 2.52, 0);
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 14), accentMat);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 14), goldMat);
  r2.rotation.y = Math.PI / 2;
  crest.add(r1, r2);
  g.add(crest);
  animatedProps.push((dt) => { crest.rotation.y += dt * 2.2; });

  return { group: g, colH: 2.65, signY: 3.35, hw: 0.74, hd: 0.58 };
}
