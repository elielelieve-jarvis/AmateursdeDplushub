/**
 * DeepTalk · Le Refuge — Chalet Alpin Visitable, Feu de Camp, Belvédère, Boussole 3D & Fumées
 * Correctif V6.5 inclus : garde-corps latéraux et retours proprement rattachés aux murs du chalet
 * avec poteaux d'angle, poteaux d'escalier et balustres complets.
 */

import * as THREE from 'three';
import { PLATEAU_Y, CHALET_FLOOR_Y, getTerrainHeight, lerp } from './terrain.js';
import { getPropMat, addBox, createRugTexture, createSmokeTexture } from './textures.js';

/**
 * Construit le chalet visitable, son mobilier interactif, la Boussole du Temps,
 * le coin feu de camp, le banc du Belvédère, la longue-vue et les systèmes de fumée.
 */
export function createChaletAndLandmarks(scene, interactables, rockMat) {
  function regInteract(mesh, data) {
    mesh.userData = data;
    interactables.push(mesh);
    return mesh;
  }

  const chaletGroup = new THREE.Group();
  scene.add(chaletGroup);

  // Matériaux procéduraux HD
  const matStoneBase = getPropMat('stone', 4, 0.8, 0.92, 0.05);
  const matDeck = getPropMat('deck', 4, 3, 0.84, 0.03);
  const matParquet = getPropMat('parquet', 3.5, 3, 0.72, 0.02);
  const matWallH = getPropMat('larch', 3, 1.5, 0.82, 0.035);
  const matWallSide = getPropMat('larch', 2.4, 1.5, 0.82, 0.035);
  const matBeam = getPropMat('darkWood', 1, 2, 0.84, 0.03);
  const matRoof = getPropMat('shingle', 5, 3, 0.88, 0.05);
  const matBrick = getPropMat('brick', 1.4, 1.4, 0.9, 0.04);
  const matShutter = new THREE.MeshStandardMaterial({ color: 0x225238, roughness: 0.76 });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0xd9eeff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.12
  });
  const matSofa = new THREE.MeshStandardMaterial({ color: 0x8f4332, roughness: 0.92 });
  const matCushion = new THREE.MeshStandardMaterial({ color: 0xe6d3b3, roughness: 0.9 });
  const matBrass = new THREE.MeshStandardMaterial({
    color: 0xd9a13b,
    metalness: 0.78,
    roughness: 0.26
  });

  const wy = CHALET_FLOOR_Y;

  // -------------------------------------------------------------------------
  // 1. SOUBASSEMENT, TERRASSE, PILOTIS & ESCALIER
  // -------------------------------------------------------------------------
  addBox(chaletGroup, 9.4, 0.66, 7.6, matStoneBase, 0, PLATEAU_Y + 0.23, 2.8);
  addBox(chaletGroup, 11.8, 0.18, 4.9, matDeck, 0, wy - 0.09, -3.25);
  addBox(chaletGroup, 9.1, 0.18, 7.3, matParquet, 0, wy - 0.09, 2.8);

  // Pilotis avant + pilotis sous les ailes latérales de la terrasse
  [-5.4, -2.2, 2.2, 5.4].forEach((px) => {
    addBox(chaletGroup, 0.28, 0.85, 0.28, matBeam, px, PLATEAU_Y + 0.15, -5.3);
  });
  [-5.4, 5.4].forEach((px) => {
    addBox(chaletGroup, 0.28, 0.85, 0.28, matBeam, px, PLATEAU_Y + 0.15, -1.1);
  });

  // Escalier d'accès (4 marches)
  for (let s = 0; s < 4; s++) {
    addBox(chaletGroup, 3.1, 0.16, 0.44, matDeck, 0, wy - 0.14 - s * 0.14, -5.85 - s * 0.42);
  }

  // -------------------------------------------------------------------------
  // 2. GARDE-CORPS DE TERRASSE CORRIGÉS (100 % RATTACHÉS AU CHALET)
  // -------------------------------------------------------------------------
  // Côtés gauche & droit (de l'avant z = -5.55 jusqu'à la façade z = -0.85) + retour vers les murs (±4.55)
  [-1, 1].forEach((side) => {
    const rx = side * 5.75;
    // Poteaux d'angle avant & arrière de la terrasse
    addBox(chaletGroup, 0.12, 0.94, 0.12, matBeam, rx, wy + 0.47, -5.55);
    addBox(chaletGroup, 0.12, 0.94, 0.12, matBeam, rx, wy + 0.47, -0.85);
    // Lisses latérales haute & intermédiaire
    addBox(chaletGroup, 0.10, 0.09, 4.82, matBeam, rx, wy + 0.88, -3.2);
    addBox(chaletGroup, 0.06, 0.06, 4.74, matBeam, rx, wy + 0.45, -3.2);
    // Balustres verticaux sur toute la longueur latérale
    for (let bz = -4.95; bz <= -1.35; bz += 0.68) {
      addBox(chaletGroup, 0.06, 0.82, 0.06, matBeam, rx, wy + 0.44, bz);
    }

    // Retour arrière reliant l'angle de la terrasse (±5.75) directement au poteau d'angle du chalet (±4.55)
    const retCx = side * 5.15;
    addBox(chaletGroup, 1.24, 0.09, 0.10, matBeam, retCx, wy + 0.88, -0.85);
    addBox(chaletGroup, 1.24, 0.06, 0.06, matBeam, retCx, wy + 0.45, -0.85);
    addBox(chaletGroup, 0.06, 0.82, 0.06, matBeam, side * 5.15, wy + 0.44, -0.85);
  });

  // Façade avant de la terrasse (de part et d'autre de l'escalier) + poteaux d'encadrement d'escalier
  [[-5.75, -1.65], [1.65, 5.75]].forEach(([x0, x1]) => {
    const cx = (x0 + x1) * 0.5;
    const w = x1 - x0;
    addBox(chaletGroup, w, 0.09, 0.10, matBeam, cx, wy + 0.88, -5.55);
    addBox(chaletGroup, w, 0.06, 0.06, matBeam, cx, wy + 0.45, -5.55);
    for (let bx = x0 + 0.52; bx <= x1 - 0.35; bx += 0.65) {
      addBox(chaletGroup, 0.06, 0.82, 0.06, matBeam, bx, wy + 0.44, -5.55);
    }
  });
  // Poteaux robustes en haut de l'escalier
  [-1.65, 1.65].forEach((sx) => {
    addBox(chaletGroup, 0.13, 0.96, 0.13, matBeam, sx, wy + 0.48, -5.55);
  });

  // -------------------------------------------------------------------------
  // 3. MURS DÉCOUPÉS, FENÊTRES FLEURIES, TOITURE & PORTE OUVRABLE
  // -------------------------------------------------------------------------
  // Façade avant (z = -0.8)
  addBox(chaletGroup, 1.0, 3.2, 0.24, matWallH, -4.0, wy + 1.6, -0.8);
  addBox(chaletGroup, 1.0, 3.2, 0.24, matWallH, 4.0, wy + 1.6, -0.8);
  addBox(chaletGroup, 0.92, 3.2, 0.24, matWallH, -1.14, wy + 1.6, -0.8);
  addBox(chaletGroup, 0.92, 3.2, 0.24, matWallH, 1.14, wy + 1.6, -0.8);
  addBox(chaletGroup, 1.9, 0.9, 0.24, matWallH, -2.55, wy + 0.45, -0.8);
  addBox(chaletGroup, 1.9, 0.9, 0.24, matWallH, 2.55, wy + 0.45, -0.8);
  addBox(chaletGroup, 1.9, 1.05, 0.24, matWallH, -2.55, wy + 2.675, -0.8);
  addBox(chaletGroup, 1.9, 1.05, 0.24, matWallH, 2.55, wy + 2.675, -0.8);
  addBox(chaletGroup, 1.36, 0.96, 0.24, matWallH, 0, wy + 2.72, -0.8);

  // Murs latéraux et mur arrière
  addBox(chaletGroup, 0.24, 3.2, 7.2, matWallSide, -4.5, wy + 1.6, 2.8);
  addBox(chaletGroup, 0.24, 3.2, 7.2, matWallSide, 4.5, wy + 1.6, 2.8);
  addBox(chaletGroup, 9.0, 3.2, 0.24, matWallH, 0, wy + 1.6, 6.4);

  // Poteaux d'angle apparents
  [[-4.55, -0.82], [4.55, -0.82], [-4.55, 6.42], [4.55, 6.42]].forEach(([px, pz]) => {
    addBox(chaletGroup, 0.28, 3.25, 0.28, matBeam, px, wy + 1.62, pz);
  });

  // Fenêtres, volets verts & jardinières fleuries
  const flColors = [0xf43f5e, 0xfbbf24, 0xfef08a, 0xfb7185, 0xffffff];
  [-2.55, 2.55].forEach((fx) => {
    addBox(chaletGroup, 1.92, 0.08, 0.3, matBeam, fx, wy + 0.91, -0.8);
    addBox(chaletGroup, 1.92, 0.08, 0.3, matBeam, fx, wy + 2.15, -0.8);
    addBox(chaletGroup, 0.06, 1.24, 0.08, matBeam, fx, wy + 1.53, -0.8);
    addBox(chaletGroup, 1.86, 0.05, 0.08, matBeam, fx, wy + 1.53, -0.8);
    addBox(chaletGroup, 1.82, 1.18, 0.03, matGlass, fx, wy + 1.53, -0.8, false);
    addBox(chaletGroup, 0.55, 1.22, 0.06, matShutter, fx - 1.24, wy + 1.53, -0.96);
    addBox(chaletGroup, 0.55, 1.22, 0.06, matShutter, fx + 1.24, wy + 1.53, -0.96);
    addBox(chaletGroup, 1.65, 0.22, 0.26, matBeam, fx, wy + 0.78, -1.04);

    for (let f = 0; f < 5; f++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 7, 7),
        new THREE.MeshStandardMaterial({ color: flColors[f], roughness: 0.7 })
      );
      fl.position.set(fx - 0.6 + f * 0.3, wy + 0.95, -1.04);
      chaletGroup.add(fl);
    }
  });

  // Pignons triangulaires + toiture en bardeaux + poutre faîtière
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.62, 0);
  gableShape.lineTo(4.62, 0);
  gableShape.lineTo(0, 2.45);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.22, bevelEnabled: false });

  const gFront = new THREE.Mesh(gableGeo, matWallH);
  gFront.position.set(0, wy + 3.2, -0.91);
  gFront.castShadow = true;
  chaletGroup.add(gFront);

  const gBack = new THREE.Mesh(gableGeo, matWallH);
  gBack.position.set(0, wy + 3.2, 6.29);
  gBack.castShadow = true;
  chaletGroup.add(gBack);

  const roofPitch = Math.atan2(2.45, 4.62);
  const roofLen = Math.hypot(4.62, 2.45) + 1.35;
  [-1, 1].forEach((side) => {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(roofLen, 0.22, 10.6), matRoof);
    slope.position.set(
      side * (roofLen * 0.5 - 0.04) * Math.cos(roofPitch),
      wy + 5.72 - roofLen * 0.5 * Math.sin(roofPitch),
      2.35
    );
    slope.rotation.z = -side * roofPitch;
    slope.castShadow = true;
    slope.receiveShadow = true;
    chaletGroup.add(slope);
  });
  addBox(chaletGroup, 0.28, 0.34, 10.8, matBeam, 0, wy + 5.56, 2.35);

  // Porte ouvrable sur pivot gauche
  const state = {
    isDoorOpen: true,
    isHearthOn: true,
    isFireOn: true,
    areLightsOn: true
  };
  let doorAngle = -Math.PI * 0.56;
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.66, wy, -0.8);
  doorPivot.rotation.y = doorAngle;
  chaletGroup.add(doorPivot);
  const doorMesh = addBox(doorPivot, 1.32, 2.22, 0.1, matBeam, 0.66, 1.11, 0, true);
  addBox(doorPivot, 0.08, 0.08, 0.18, matBrass, 1.12, 1.05, 0, false);
  regInteract(doorMesh, { interactType: 'door', label: '🚪 Ouvrir / Fermer la porte [Clic / F]' });

  // -------------------------------------------------------------------------
  // 4. INTÉRIEUR COSY : TAPIS, CHEMINÉE EN U CREUX, CANAPÉ, TABLE & CAFÉ
  // -------------------------------------------------------------------------
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 3.0),
    new THREE.MeshStandardMaterial({ map: createRugTexture(), roughness: 0.95 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, wy + 0.015, 2.5);
  rug.receiveShadow = true;
  chaletGroup.add(rug);

  const matChimStone = getPropMat('stone', 1.2, 1.6, 0.9, 0.05);
  addBox(chaletGroup, 2.5, 0.18, 1.15, matChimStone, 0, wy + 0.09, 5.7);
  addBox(chaletGroup, 0.45, 1.35, 1.0, matChimStone, -0.92, wy + 0.85, 5.75);
  addBox(chaletGroup, 0.45, 1.35, 1.0, matChimStone, 0.92, wy + 0.85, 5.75);
  addBox(chaletGroup, 1.4, 1.35, 0.14, matBrick, 0, wy + 0.85, 6.22);
  addBox(chaletGroup, 2.65, 0.16, 1.12, matBeam, 0, wy + 1.6, 5.72);
  addBox(chaletGroup, 1.85, 2.2, 0.92, matChimStone, 0, wy + 2.78, 5.78);
  addBox(chaletGroup, 0.95, 2.6, 0.95, matChimStone, 0, wy + 5.8, 5.78);

  const hearthFlames = new THREE.Group();
  hearthFlames.position.set(0, wy + 0.24, 5.78);
  chaletGroup.add(hearthFlames);
  addBox(hearthFlames, 0.75, 0.12, 0.14, matBeam, 0, 0.04, 0, false).rotation.y = 0.22;
  addBox(hearthFlames, 0.68, 0.12, 0.14, matBeam, 0.05, 0.10, -0.03, false).rotation.y = -0.35;
  const hf1 = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.58, 7),
    new THREE.MeshBasicMaterial({ color: 0xff6b1a })
  );
  hf1.position.set(0, 0.34, 0);
  hearthFlames.add(hf1);
  const hf2 = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.38, 6),
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );
  hf2.position.set(0.03, 0.28, 0.02);
  hearthFlames.add(hf2);

  const hearthHit = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.1, 0.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hearthHit.position.set(0, wy + 0.72, 5.75);
  chaletGroup.add(hearthHit);
  regInteract(hearthHit, {
    interactType: 'hearth',
    label: '🔥 Allumer / Éteindre la cheminée [Clic / F]'
  });

  const hearthLight = new THREE.PointLight(0xff8c3b, 3.6, 12, 1.5);
  hearthLight.position.set(0, wy + 0.95, 5.15);
  chaletGroup.add(hearthLight);

  // Canapé
  const sofaMesh = addBox(chaletGroup, 2.6, 0.45, 0.95, matSofa, 0, wy + 0.24, 2.35);
  addBox(chaletGroup, 2.6, 0.65, 0.22, matSofa, 0, wy + 0.68, 1.98);
  addBox(chaletGroup, 0.22, 0.55, 0.95, matSofa, -1.2, wy + 0.52, 2.35);
  addBox(chaletGroup, 0.22, 0.55, 0.95, matSofa, 1.2, wy + 0.52, 2.35);
  addBox(chaletGroup, 0.45, 0.36, 0.16, matCushion, -0.75, wy + 0.62, 2.2);
  addBox(chaletGroup, 0.45, 0.36, 0.16, matCushion, 0.75, wy + 0.62, 2.2);
  regInteract(sofaMesh, {
    interactType: 'sit',
    seatPos: new THREE.Vector3(0, wy + 1.18, 2.42),
    seatYaw: Math.PI,
    seatMsg: 'Installé sur le canapé face à la cheminée (Espace pour se lever)',
    label: "🛋️ S'asseoir sur le canapé [Clic / F]"
  });

  // Table basse + tasse
  addBox(chaletGroup, 1.35, 0.08, 0.72, matBeam, 0, wy + 0.46, 3.65);
  [[-0.55, -0.26], [0.55, -0.26], [-0.55, 0.26], [0.55, 0.26]].forEach(([lx, lz]) => {
    addBox(chaletGroup, 0.08, 0.44, 0.08, matBeam, lx, wy + 0.22, 3.65 + lz);
  });
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
  const innerMug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 12), mugMat);
  innerMug.position.set(0.22, wy + 0.56, 3.62);
  chaletGroup.add(innerMug);
  regInteract(innerMug, {
    interactType: 'coffee',
    label: '☕ Prendre une gorgée de café chaud [Clic / F]'
  });

  // Fauteuils terrasse + petite table café
  [-3.4, -1.9].forEach((cx, i) => {
    const ch = addBox(chaletGroup, 0.82, 0.42, 0.82, matWallH, cx, wy + 0.22, -3.55);
    addBox(chaletGroup, 0.82, 0.75, 0.12, matWallH, cx, wy + 0.68, -3.18);
    regInteract(ch, {
      interactType: 'sit',
      seatPos: new THREE.Vector3(cx, wy + 1.18, -3.65),
      seatYaw: 0.05,
      seatMsg: 'Détente sur la terrasse face aux sommets (Espace pour se lever)',
      label: "🪑 S'asseoir sur la terrasse [Clic / F]"
    });
    if (i === 0) {
      addBox(chaletGroup, 0.55, 0.42, 0.55, matBeam, -2.65, wy + 0.21, -3.75);
      const tMug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 12), mugMat);
      tMug.position.set(-2.65, wy + 0.48, -3.75);
      chaletGroup.add(tMug);
      regInteract(tMug, { interactType: 'coffee', label: '☕ Café chaud en terrasse [Clic / F]' });
    }
  });

  // Guirlande lumineuse
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffb347,
    emissiveIntensity: 1.5,
    roughness: 0.2
  });
  const stringLight = new THREE.PointLight(0xffc978, 1.2, 14, 1.5);
  stringLight.position.set(0, wy + 2.8, -2.1);
  chaletGroup.add(stringLight);
  for (let i = -4; i <= 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), bulbMat);
    b.position.set(i * 1.05, wy + 3.05 - Math.abs(i) * 0.04, -1.25);
    chaletGroup.add(b);
  }
  const stringHit = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.45, 0.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  stringHit.position.set(0, wy + 3.02, -1.25);
  chaletGroup.add(stringHit);
  regInteract(stringHit, {
    interactType: 'lights',
    label: '💡 Allumer / Éteindre la guirlande [Clic / F]'
  });

  // -------------------------------------------------------------------------
  // 5. BOUSSOLE DU TEMPS (ASTROLABE 3D) SUR LA TERRASSE
  // -------------------------------------------------------------------------
  const compassGroup = new THREE.Group();
  compassGroup.position.set(4.1, wy, -4.2);
  chaletGroup.add(compassGroup);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.98, 12), matStoneBase);
  ped.position.y = 0.49;
  ped.castShadow = true;
  compassGroup.add(ped);

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 12, 32), matBrass);
  ringOuter.position.y = 1.24;
  ringOuter.rotation.x = Math.PI * 0.15;
  compassGroup.add(ringOuter);

  const compassDial = new THREE.Group();
  compassDial.position.y = 1.24;
  compassGroup.add(compassDial);
  compassDial.add(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 10, 28), matBrass));

  const compassSunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  compassSunOrb.position.set(0, 0.28, 0);
  compassDial.add(compassSunOrb);

  const compassMoonOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xc7d2fe })
  );
  compassMoonOrb.position.set(0, -0.28, 0);
  compassDial.add(compassMoonOrb);

  const compassHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  compassHit.position.y = 1.22;
  compassGroup.add(compassHit);
  regInteract(compassHit, {
    interactType: 'compass',
    label: "🧭 Boussole du Temps · Clic ou Molette pour changer l'heure"
  });

  // -------------------------------------------------------------------------
  // 6. FEU DE CAMP, 3 BÛCHES-SIÈGES, BELVÉDÈRE & LONGUE-VUE
  // -------------------------------------------------------------------------
  const firePos = new THREE.Vector3(8.8, getTerrainHeight(8.8, -8.2), -8.2);
  const campGroup = new THREE.Group();
  campGroup.position.copy(firePos);
  scene.add(campGroup);

  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), rockMat);
    st.position.set(Math.cos(a) * 0.85, 0.12, Math.sin(a) * 0.85);
    st.scale.set(1.2, 0.7, 1.0);
    st.castShadow = true;
    campGroup.add(st);
  }
  for (let i = 0; i < 4; i++) {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.05, 7), matBeam);
    lg.position.y = 0.2;
    lg.rotation.z = Math.PI * 0.36;
    lg.rotation.y = (i / 4) * Math.PI;
    campGroup.add(lg);
  }

  const campFlames = new THREE.Group();
  campGroup.add(campFlames);
  const cfOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.88, 7),
    new THREE.MeshBasicMaterial({ color: 0xff6a1a })
  );
  cfOuter.position.y = 0.46;
  campFlames.add(cfOuter);
  const cfInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.56, 6),
    new THREE.MeshBasicMaterial({ color: 0xffe680 })
  );
  cfInner.position.y = 0.38;
  campFlames.add(cfInner);

  const campLight = new THREE.PointLight(0xff8433, 3.2, 16, 1.4);
  campLight.position.set(0, 1.15, 0);
  campGroup.add(campLight);

  const campHit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 1.0, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  campHit.position.y = 0.5;
  campGroup.add(campHit);
  regInteract(campHit, {
    interactType: 'fire',
    label: '🔥 Allumer / Éteindre le feu de camp [Clic / F]'
  });

  // 3 bûches-sièges autour du foyer
  [0.65, 2.35, 4.1].forEach((ang) => {
    const lx = firePos.x + Math.cos(ang) * 2.55;
    const lz = firePos.z + Math.sin(ang) * 2.55;
    const ly = getTerrainHeight(lx, lz);
    const logSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.45, 9), matBeam);
    logSeat.position.set(lx, ly + 0.24, lz);
    logSeat.rotation.z = Math.PI / 2;
    logSeat.rotation.y = -ang;
    logSeat.castShadow = true;
    logSeat.receiveShadow = true;
    scene.add(logSeat);
    regInteract(logSeat, {
      interactType: 'sit',
      seatPos: new THREE.Vector3(lx, ly + 1.15, lz),
      seatYaw: Math.atan2(lx - firePos.x, lz - firePos.z),
      seatMsg: 'Assis au coin du feu de camp (Espace pour se lever)',
      label: "🪵 S'asseoir près du feu [Clic / F]"
    });
  });

  // Banc du Belvédère
  const benchX = -13.5;
  const benchZ = -16.5;
  const benchY = getTerrainHeight(benchX, benchZ);
  const benchGroup = new THREE.Group();
  benchGroup.position.set(benchX, benchY, benchZ);
  benchGroup.rotation.y = 0.28;
  scene.add(benchGroup);
  const benchSeat = addBox(benchGroup, 1.9, 0.12, 0.52, matWallH, 0, 0.48, 0, true);
  addBox(benchGroup, 0.14, 0.48, 0.44, matBeam, -0.72, 0.24, 0, true);
  addBox(benchGroup, 0.14, 0.48, 0.44, matBeam, 0.72, 0.24, 0, true);
  regInteract(benchSeat, {
    interactType: 'sit',
    seatPos: new THREE.Vector3(benchX, benchY + 1.25, benchZ),
    seatYaw: 0.28,
    seatMsg: 'Pause contemplation au Belvédère (Espace pour se lever)',
    label: "🪑 S'asseoir au Belvédère [Clic / F]"
  });

  // Longue-vue sur trépied
  const telePos = { x: -11.4, z: -16.8, y: getTerrainHeight(-11.4, -16.8) };
  const teleGroup = new THREE.Group();
  teleGroup.position.set(telePos.x, telePos.y, telePos.z);
  scene.add(teleGroup);
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.48, 6), matBeam);
    const a = (i / 3) * Math.PI * 2;
    leg.position.set(Math.cos(a) * 0.26, 0.7, Math.sin(a) * 0.26);
    leg.rotation.z = Math.cos(a) * 0.25;
    leg.rotation.x = -Math.sin(a) * 0.25;
    teleGroup.add(leg);
  }
  const teleTube = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.85, 14), matBrass);
  teleTube.position.set(0, 1.44, 0);
  teleTube.rotation.x = Math.PI / 2 - 0.08;
  teleTube.rotation.z = -0.15;
  teleGroup.add(teleTube);
  const teleHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  teleHit.position.set(0, 1.42, 0);
  teleGroup.add(teleHit);
  regInteract(teleHit, {
    interactType: 'telescope',
    label: '🔭 Observer les sommets et constellations [Clic / F]'
  });

  // -------------------------------------------------------------------------
  // 7. FUMÉE ORGANIQUE VOLUMÉTRIQUE (CHEMINÉE + FEU DE CAMP)
  // -------------------------------------------------------------------------
  const smokeTex = createSmokeTexture();
  function createSmokeSystem(origin, count, scaleBase) {
    const puffs = [];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: 0xeaf0f6,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      scene.add(sp);
      puffs.push({
        sp,
        age: (i / count) * 4.5,
        life: 3.8 + Math.random() * 1.4,
        drift: (Math.random() - 0.5) * 0.35
      });
    }
    return { origin: origin.clone(), puffs, scaleBase, enabled: true };
  }

  const cSmokeDay = new THREE.Color(0xf2f6fa);
  const cSmokeNight = new THREE.Color(0x55647a);
  const cSmokeTint = new THREE.Color();

  function updateSmoke(sys, dt, elapsed, wind, nightFactor) {
    cSmokeTint.copy(cSmokeDay).lerp(cSmokeNight, nightFactor * 0.65);
    sys.puffs.forEach((p) => {
      p.age += dt;
      if (p.age > p.life) p.age = 0;
      const t = p.age / p.life;
      if (!sys.enabled) {
        p.sp.material.opacity = lerp(p.sp.material.opacity, 0, Math.min(1, dt * 4));
        return;
      }
      p.sp.position.set(
        sys.origin.x + t * t * (1.2 + wind * 4.2) + Math.sin(elapsed * 0.9 + p.drift * 10) * 0.25 * t,
        sys.origin.y + t * (3.6 + sys.scaleBase * 1.8),
        sys.origin.z + t * p.drift * 2.2
      );
      const s = sys.scaleBase * (0.55 + t * 2.6);
      p.sp.scale.set(s, s, 1);
      p.sp.material.color.copy(cSmokeTint);
      p.sp.material.opacity = Math.sin(t * Math.PI) * 0.34 * (1 - t * 0.35);
    });
  }

  const chimneySmoke = createSmokeSystem(new THREE.Vector3(0, wy + 7.15, 5.78), 16, 1.05);
  const campSmoke = createSmokeSystem(new THREE.Vector3(firePos.x, firePos.y + 0.95, firePos.z), 12, 0.72);

  // Setters d'état (appelés par les interactions locales OU par Firebase)
  function setDoorOpen(v) {
    state.isDoorOpen = Boolean(v);
  }
  function setHearthOn(v) {
    state.isHearthOn = Boolean(v);
    hearthFlames.visible = state.isHearthOn;
    hearthLight.visible = state.isHearthOn;
    chimneySmoke.enabled = state.isHearthOn;
  }
  function setFireOn(v) {
    state.isFireOn = Boolean(v);
    campFlames.visible = state.isFireOn;
    campLight.visible = state.isFireOn;
    campSmoke.enabled = state.isFireOn;
  }
  function setLightsOn(v) {
    state.areLightsOn = Boolean(v);
  }

  /**
   * Animation frame par frame du chalet (porte, guirlande, boussole, flammes, fumées).
   */
  function update(dt, elapsed, wind, nightFactor, sunAngle) {
    doorAngle = lerp(doorAngle, state.isDoorOpen ? -Math.PI * 0.56 : 0, Math.min(1, dt * 6));
    doorPivot.rotation.y = doorAngle;

    bulbMat.emissiveIntensity = state.areLightsOn ? lerp(0.55, 2.2, nightFactor) : 0;
    stringLight.intensity = state.areLightsOn ? lerp(0.45, 2.6, nightFactor) : 0;
    compassDial.rotation.z = -sunAngle + Math.PI * 0.5;

    updateSmoke(chimneySmoke, dt, elapsed, wind, nightFactor);
    updateSmoke(campSmoke, dt, elapsed, wind, nightFactor);

    const flk = 0.9 + Math.sin(elapsed * 13) * 0.09 + Math.cos(elapsed * 21) * 0.06;
    if (state.isHearthOn) {
      hf1.scale.set(1, flk, 1);
      hf2.scale.set(1, flk * 1.08, 1);
      hearthLight.intensity = 3.2 + flk * 0.85;
    }
    if (state.isFireOn) {
      cfOuter.scale.set(1, flk, 1);
      cfInner.scale.set(1, flk * 1.1, 1);
      campLight.intensity = 2.9 + flk * 0.85;
    }
  }

  return {
    state,
    setDoorOpen,
    setHearthOn,
    setFireOn,
    setLightsOn,
    firePos,
    telePos,
    matBeam,
    update
  };
}
