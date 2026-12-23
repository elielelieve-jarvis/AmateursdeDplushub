import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function makeLabelTex(bg, border, text, sub, textCol = "#ffffff") {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = border; g.lineWidth = 8;
  g.strokeRect(4, 4, 120, 120);
  g.fillStyle = textCol; g.font = "900 34px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 64, 50);
  g.fillStyle = "#f8fafc"; g.font = "800 18px 'Segoe UI', sans-serif";
  g.fillText(sub, 64, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =========================================================
// 1. ⚡ GEL AUX GLUCIDES (ENDURANCE D+)
// =========================================================
function buildCarbGelModel() {
  const root = new THREE.Group();
  const pouchGroup = new THREE.Group();
  root.add(pouchGroup);

  const gelMat = new THREE.MeshLambertMaterial({ color: 0x16a34a });
  const labelMat = new THREE.MeshBasicMaterial({
    map: makeLabelTex("#052e16", "#22c55e", "GEL D+", "40g GLUC.", "#facc15")
  });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const yellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  // Sachet souple aplati
  const pouch = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.19, 0.036),
    [gelMat, gelMat, gelMat, gelMat, labelMat, labelMat]
  );
  const crimpBot = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.016, 0.012), yellowMat);
  crimpBot.position.y = -0.10;
  const crimpTop = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.016), yellowMat);
  crimpTop.position.y = 0.10;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.034, 8), whiteMat);
  nozzle.position.y = 0.122;

  pouchGroup.add(pouch, crimpBot, crimpTop, nozzle);

  // Languette détachable qui s'envole quand tu l'arraches
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.145, 0);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.016), yellowMat);
  capGroup.add(tab);
  root.add(capGroup);

  return { root, pouchGroup, capGroup };
}

// =========================================================
// 2. ❤️ PLASTRON / PLAQUE BLINDÉE (MASTODONTE)
// =========================================================
function buildJuggArmorModel() {
  const root = new THREE.Group();
  const redMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const heartMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Plaque balistique frontale biseautée
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.042), redMat);
  const bevelTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.044), whiteMat);
  bevelTop.position.y = 0.18;
  const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.05), whiteMat);
  trimL.position.x = -0.16;
  const trimR = trimL.clone(); trimR.position.x = 0.16;

  // Emblème blindé + croix au centre
  const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), darkMat);
  badge.scale.set(1.0, 1.0, 0.35);
  badge.position.set(0, 0.02, 0.025);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.02), goldMat);
  crossH.position.set(0, 0.02, 0.042);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.08, 0.02), goldMat);
  crossV.position.set(0, 0.02, 0.042);

  // Sangles d'épaules qui se serrent à la pose
  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.022), darkMat);
  strapL.position.set(-0.11, 0.22, -0.02);
  const strapR = strapL.clone(); strapR.position.x = 0.11;

  // Voyant d'armure activée
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.015), heartMat);
  led.position.set(0, -0.12, 0.026);

  root.add(plate, bevelTop, trimL, trimR, badge, crossH, crossV, strapL, strapR, led);
  return { root, led };
}

// =========================================================
// 3. 💙 SERINGUE BIO (QUICK REVIVE)
// =========================================================
function buildReviveSyringeModel() {
  const root = new THREE.Group();
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe, transparent: true, opacity: 0.38, depthWrite: false
  });
  const liquidMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const metalMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

  // Cylindre principal
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 10), glassMat);
  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.012, 0.045), whiteMat);
  flange.position.y = 0.09;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.028, 8), metalMat);
  collar.position.y = -0.104;
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, 0.085, 6), metalMat);
  needle.position.y = -0.155;

  // Liquide bleu qui se vide pendant l'injection (ancré au fond du tube)
  const liquidPivot = new THREE.Group();
  liquidPivot.position.y = -0.085;
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.16, 10), liquidMat);
  liquid.position.y = 0.08;
  liquidPivot.add(liquid);

  // Piston qui s'enfonce
  const plunger = new THREE.Group();
  plunger.position.y = 0.085;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), whiteMat);
  rod.position.y = 0.065;
  const stopper = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 10), new THREE.MeshLambertMaterial({ color: 0x0f172a }));
  const thumbPad = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 10), whiteMat);
  thumbPad.position.y = 0.135;
  plunger.add(rod, stopper, thumbPad);

  root.add(barrel, flange, collar, needle, liquidPivot, plunger);
  return { root, liquidPivot, plunger };
}

// =========================================================
// 4. 🔄 CANETTE SPEED COLA (RECHARGE RAPIDE)
// =========================================================
function buildSpeedCanModel() {
  const root = new THREE.Group();
  const canMat = new THREE.MeshLambertMaterial({ color: 0x059669 });
  const labelMat = new THREE.MeshBasicMaterial({
    map: makeLabelTex("#022c22", "#10b981", "SPEED", "RECHARGE x2", "#6ee7b7")
  });
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const glowRingMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.175, 12), canMat);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.11, 12, 1, true), labelMat);
  const topRim = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.016, 12), chromeMat);
  topRim.position.y = 0.094;
  const botRim = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.014, 12), chromeMat);
  botRim.position.y = -0.094;
  const glowBand = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.005, 6, 14), glowRingMat);
  glowBand.rotation.x = Math.PI / 2;
  glowBand.position.y = 0.068;

  // Goupille qui bascule à l'ouverture
  const tabPivot = new THREE.Group();
  tabPivot.position.set(0, 0.104, 0.012);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.005, 0.036), chromeMat);
  tab.position.z = -0.012;
  tabPivot.add(tab);

  root.add(body, label, topRim, botRim, glowBand, tabPivot);
  return { root, tabPivot };
}

// =========================================================
// 5. 🔥 BOUTEILLE AMBRÉE (DÉGÂTS x2 / DOUBLE TAP)
// =========================================================
function buildDoubleBottleModel() {
  const root = new THREE.Group();
  const bottleMat = new THREE.MeshLambertMaterial({ color: 0xc2410c });
  const labelMat = new THREE.MeshBasicMaterial({
    map: makeLabelTex("#431407", "#f97316", "x2 DMG", "DOUBLE TAP", "#facc15")
  });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.135, 12), bottleMat);
  base.position.y = -0.03;
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.046, 0.055, 12), bottleMat);
  shoulder.position.y = 0.065;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.020, 0.068, 10), bottleMat);
  neck.position.y = 0.125;
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.095, 12, 1, true), labelMat);
  label.position.y = -0.025;

  // Capsule dorée qui saute au décapsulage
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.164, 0);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.016, 10), goldMat);
  capGroup.add(cap);

  root.add(base, shoulder, neck, label, capGroup);
  return { root, capGroup };
}

// =========================================================
// RIG COMPLET D'ANIMATIONS D'ATOUTS (1RE PERSONNE)
// =========================================================
export function createPerkConsumableRig(camera) {
  const rigRoot = new THREE.Group();
  rigRoot.visible = false;
  camera.add(rigRoot);

  const models = {
    stamina: buildCarbGelModel(),
    jugg: buildJuggArmorModel(),
    revive: buildReviveSyringeModel(),
    speed: buildSpeedCanModel(),
    double: buildDoubleBottleModel()
  };

  Object.values(models).forEach((m) => {
    m.root.visible = false;
    rigRoot.add(m.root);
  });

  let activePerk = null;
  let elapsed = 0;
  let duration = 1.3;

  function hideAll() {
    Object.values(models).forEach((m) => { m.root.visible = false; });
    rigRoot.visible = false;
  }

  function play(perk) {
    const key = models[perk] ? perk : "speed";
    hideAll();
    activePerk = key;
    elapsed = 0;
    duration = key === "jugg" || key === "stamina" ? 1.35 : 1.25;

    const m = models[key];
    m.root.visible = true;
    m.root.position.set(0, -0.5, -0.45);
    m.root.rotation.set(0, 0, 0);
    m.root.scale.set(1, 1, 1);

    // Reset des sous-pièces animées
    if (key === "stamina") {
      m.pouchGroup.scale.set(1, 1, 1);
      m.capGroup.position.set(0, 0.145, 0);
      m.capGroup.rotation.set(0, 0, 0);
      m.capGroup.visible = true;
    } else if (key === "revive") {
      m.liquidPivot.scale.set(1, 1, 1);
      m.plunger.position.y = 0.085;
    } else if (key === "speed") {
      m.tabPivot.rotation.x = 0;
    } else if (key === "double") {
      m.capGroup.position.set(0, 0.164, 0);
      m.capGroup.rotation.set(0, 0, 0);
      m.capGroup.visible = true;
    }

    rigRoot.visible = true;
  }

  function cancel() {
    activePerk = null;
    elapsed = 0;
    hideAll();
  }

  function isPlaying() {
    return activePerk !== null;
  }

  function update(dt) {
    if (!activePerk) return false;
    elapsed += dt;
    const t = elapsed / duration;
    if (t >= 1) {
      cancel();
      return false;
    }

    const m = models[activePerk];

    if (activePerk === "stamina") {
      // ⚡ GEL AUX GLUCIDES : monte -> arrache la languette -> presse le sachet vers la bouche
      if (t < 0.22) {
        const u = clamp01(t / 0.22);
        const e = 1 - Math.pow(1 - u, 3);
        m.root.position.set(0.14, -0.48 + e * 0.30, -0.44);
        m.root.rotation.set(0.05, -0.25, 0.08);
      } else if (t < 0.36) {
        const u = clamp01((t - 0.22) / 0.14);
        m.root.position.set(0.14 - u * 0.04, -0.18 + Math.sin(u * Math.PI) * 0.03, -0.42);
        m.root.rotation.set(0.05, -0.20, 0.08 - Math.sin(u * Math.PI) * 0.25);
        // Languette arrachée qui s'envole à droite
        m.capGroup.position.set(u * 0.26, 0.145 + Math.sin(u * Math.PI) * 0.08 - u * u * 0.14, u * 0.06);
        m.capGroup.rotation.z = -u * 5.0;
      } else if (t < 0.82) {
        const u = clamp01((t - 0.36) / 0.46);
        m.capGroup.visible = false;
        const bring = Math.min(1, u * 2.5);
        const squeeze = Math.max(0, (u - 0.18) / 0.82);
        const pulse = Math.sin(squeeze * Math.PI * 3) * 0.012;
        m.root.position.set(0.10 - bring * 0.09, -0.18 + bring * 0.11 + pulse, -0.42 + bring * 0.12);
        m.root.rotation.set(-bring * 0.65, -0.20 * (1 - bring), -bring * 0.15);
        // Effet de pression sur le sachet de gel !
        m.pouchGroup.scale.set(1 + squeeze * 0.12, 1 - squeeze * 0.18, 1 - squeeze * 0.65);
      } else {
        const u = clamp01((t - 0.82) / 0.18);
        m.root.position.set(0.01 + u * 0.18, -0.07 - u * 0.42, -0.30 - u * 0.14);
        m.root.rotation.set(-0.65 * (1 - u), u * 0.5, -0.15 - u * 0.6);
      }
      return true;
    }

    if (activePerk === "jugg") {
      // ❤️ PLASTRON MASTODONTE : monte devant soi -> se plaque contre le torse avec enclenchement
      if (t < 0.30) {
        const u = clamp01(t / 0.30);
        const e = 1 - Math.pow(1 - u, 3);
        m.root.position.set(0, -0.58 + e * 0.42, -0.50);
        m.root.rotation.set(0.18 * (1 - e), 0, 0);
      } else if (t < 0.68) {
        const u = clamp01((t - 0.30) / 0.38);
        const e = u * u * (3 - 2 * u);
        m.root.position.set(0, -0.16 - e * 0.12, -0.50 + e * 0.25);
        m.root.rotation.set(e * 0.52, 0, 0);
      } else {
        const u = clamp01((t - 0.68) / 0.32);
        const snap = u < 0.28 ? Math.sin((u / 0.28) * Math.PI) * 0.025 : 0;
        m.root.position.set(0, -0.28 - u * 0.32 + snap, -0.25 + snap);
        m.root.rotation.set(0.52 + u * 0.35, 0, 0);
        m.led.material.color.setHex(u < 0.45 ? 0xfacc15 : 0xef4444);
      }
      return true;
    }

    if (activePerk === "revive") {
      // 💙 SERINGUE QUICK REVIVE : arrive -> pique l'avant-bras -> vide le sérum bleu
      if (t < 0.26) {
        const u = clamp01(t / 0.26);
        const e = 1 - Math.pow(1 - u, 3);
        m.root.position.set(0.32 - e * 0.20, -0.36 + e * 0.22, -0.42);
        m.root.rotation.set(0.25, 0.2, 0.62);
      } else if (t < 0.40) {
        const u = clamp01((t - 0.26) / 0.14);
        m.root.position.set(0.12 - u * 0.14, -0.14 - u * 0.06, -0.42 + u * 0.06);
        m.root.rotation.set(0.32, 0.25, 0.72);
      } else if (t < 0.80) {
        const u = clamp01((t - 0.40) / 0.40);
        const vib = Math.sin(u * 26) * 0.003;
        m.root.position.set(-0.02 + vib, -0.20, -0.36);
        m.root.rotation.set(0.32, 0.25, 0.72);
        m.plunger.position.y = 0.085 - u * 0.155;
        m.liquidPivot.scale.y = Math.max(0.04, 1 - u * 0.96);
      } else {
        const u = clamp01((t - 0.80) / 0.20);
        m.root.position.set(-0.02 + u * 0.36, -0.20 - u * 0.26, -0.36 - u * 0.08);
        m.root.rotation.set(0.32, 0.25, 0.72 - u * 0.5);
      }
      return true;
    }

    if (activePerk === "speed") {
      // 🔄 CANETTE RECHARGE RAPIDE : clic goupille -> cul-sec nerveux -> lancer de côté
      if (t < 0.24) {
        const u = clamp01(t / 0.24);
        const e = 1 - Math.pow(1 - u, 3);
        m.root.position.set(0.16, -0.46 + e * 0.28, -0.42);
        m.root.rotation.set(0, -0.3, 0.06);
        if (u > 0.55) m.tabPivot.rotation.x = -((u - 0.55) / 0.45) * 1.3;
      } else if (t < 0.78) {
        const u = clamp01((t - 0.24) / 0.54);
        const bring = Math.min(1, u * 2.4);
        const gulp = Math.sin(u * Math.PI * 3) * 0.08;
        m.root.position.set(0.16 - bring * 0.14, -0.18 + bring * 0.10, -0.42 + bring * 0.12);
        m.root.rotation.set(bring * 1.15 + gulp, -0.3 * (1 - bring), bring * 0.12);
      } else {
        const u = clamp01((t - 0.78) / 0.22);
        m.root.position.set(0.02 + u * 0.34, -0.08 - u * 0.36, -0.30 - u * 0.16);
        m.root.rotation.set(1.15 - u * 1.4, u * 0.8, 0.12 - u * 1.2);
      }
      return true;
    }

    // 🔥 BOUTEILLE DÉGÂTS x2 : capsule qui saute -> cul-sec -> sortie rapide
    if (t < 0.28) {
      const u = clamp01(t / 0.28);
      const e = 1 - Math.pow(1 - u, 3);
      m.root.position.set(0.15, -0.48 + e * 0.30, -0.44);
      m.root.rotation.set(0, -0.25, 0.05);
      if (u > 0.48) {
        const cu = (u - 0.48) / 0.52;
        m.capGroup.position.set(cu * 0.18, 0.164 + Math.sin(cu * Math.PI) * 0.14 - cu * cu * 0.12, cu * 0.04);
        m.capGroup.rotation.set(cu * 6, 0, -cu * 8);
      }
    } else if (t < 0.80) {
      const u = clamp01((t - 0.28) / 0.52);
      m.capGroup.visible = false;
      const bring = Math.min(1, u * 2.3);
      const gulp = Math.sin(u * Math.PI * 3) * 0.07;
      m.root.position.set(0.15 - bring * 0.13, -0.18 + bring * 0.09, -0.44 + bring * 0.13);
      m.root.rotation.set(bring * 1.22 + gulp, -0.25 * (1 - bring), bring * 0.08);
    } else {
      const u = clamp01((t - 0.80) / 0.20);
      m.root.position.set(0.02 + u * 0.28, -0.09 - u * 0.42, -0.31 - u * 0.15);
      m.root.rotation.set(1.22 - u * 1.5, u * 0.6, 0.08 - u * 0.9);
    }
    return true;
  }

  function dispose() {
    cancel();
    camera.remove(rigRoot);
    rigRoot.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          mat.map?.dispose();
          mat.dispose();
        });
      }
    });
  }

  return { play, cancel, isPlaying, update, dispose };
}
