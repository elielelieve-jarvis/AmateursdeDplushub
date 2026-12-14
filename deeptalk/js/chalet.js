/**
 * DeepTalk · Le Refuge — Chalet Alpin V7 ULTRA & Lieux Interactifs
 *
 * Améliorations V7 ULTRA :
 *  - Architecture alpine soignée : pannes de toit saillantes, contrefiches sous l'auvent,
 *    fenêtres latérales panoramiques, bûcher garni sous la terrasse, garde-corps 100 % rattachés.
 *  - Fenêtres à lueur ambrée nocturne + suspension chaleureuse intérieure + lanterne de porche
 *    qui rayonnent dans le Bloom cinéma.
 *  - Guirlande guinguette sur vrai câble courbé (TubeGeometry) avec ampoules HDR.
 *  - Intérieur ultra-cosy : tableau alpin au-dessus de la cheminée, bibliothèque garnie,
 *    canapé avec plaid, tasses à vapeur délicate et braises lumineuses montant dans l'air.
 *  - Astrolabe / Boussole du Temps gravé en laiton à 3 anneaux + lanterne de sentier vers le Belvédère.
 */

import * as THREE from 'three';
import { PLATEAU_Y, CHALET_FLOOR_Y, getTerrainHeight, lerp } from './terrain.js';
import {
  getPropMat,
  addBox,
  createRugTexture,
  createSmokeTexture,
  createGlowTexture,
  createPaintingTexture
} from './textures.js';

export function createChaletAndLandmarks(scene, interactables, rockMat) {
  function regInteract(mesh, data) {
    mesh.userData = data;
    interactables.push(mesh);
    return mesh;
  }

  const chaletGroup = new THREE.Group();
  scene.add(chaletGroup);

  const glowTex = createGlowTexture();
  const smokeTex = createSmokeTexture();

  // Matériaux PBR HD
  const matStoneBase = getPropMat('stone', 4, 0.8, 0.92, 0.055);
  const matDeck = getPropMat('deck', 4, 3, 0.82, 0.032);
  const matParquet = getPropMat('parquet', 3.5, 3, 0.62, 0.022);
  const matWallH = getPropMat('larch', 3, 1.5, 0.80, 0.038);
  const matWallSide = getPropMat('larch', 2.2, 1.5, 0.80, 0.038);
  const matBeam = getPropMat('darkWood', 1, 2, 0.82, 0.032);
  const matRoof = getPropMat('shingle', 5, 3, 0.88, 0.055);
  const matBrick = getPropMat('brick', 1.4, 1.4, 0.90, 0.045);

  const matShutter = new THREE.MeshStandardMaterial({ color: 0x1f4d36, roughness: 0.72 });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.08,
    reflectivity: 0.9
  });
  // Lueur ambrée douce des fenêtres vue de l'extérieur à la tombée de la nuit
  const matWindowGlow = new THREE.MeshStandardMaterial({
    color: 0xffd79a,
    emissive: 0xffa63d,
    emissiveIntensity: 0.0,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const matSofa = new THREE.MeshStandardMaterial({ color: 0x8f3f2f, roughness: 0.92 });
  const matPlaid = new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.94 });
  const matCushion = new THREE.MeshStandardMaterial({ color: 0xefe0c4, roughness: 0.88 });
  const matCurtain = new THREE.MeshStandardMaterial({ color: 0xf2e4cc, roughness: 0.92 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x22252b, metalness: 0.78, roughness: 0.36 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xdca53d, metalness: 0.84, roughness: 0.22 });

  const wy = CHALET_FLOOR_Y;

  // -------------------------------------------------------------------------
  // 1. SOUBASSEMENT, TERRASSE, PILOTIS, ESCALIER & GARDE-CORPS RATTACHÉS
  // -------------------------------------------------------------------------
  addBox(chaletGroup, 9.4, 0.66, 7.6, matStoneBase, 0, PLATEAU_Y + 0.23, 2.8);
  addBox(chaletGroup, 11.8, 0.18, 4.9, matDeck, 0, wy - 0.09, -3.25);
  addBox(chaletGroup, 9.1, 0.18, 7.3, matParquet, 0, wy - 0.09, 2.8);

  // Pilotis avant & latéraux + poutres porteuses sous la terrasse
  [-5.4, -2.2, 2.2, 5.4].forEach((px) => {
    addBox(chaletGroup, 0.28, 0.85, 0.28, matBeam, px, PLATEAU_Y + 0.15, -5.3);
  });
  [-5.4, 5.4].forEach((px) => {
    addBox(chaletGroup, 0.28, 0.85, 0.28, matBeam, px, PLATEAU_Y + 0.15, -1.1);
  });
  addBox(chaletGroup, 11.4, 0.18, 0.22, matBeam, 0, wy - 0.26, -5.3);

  // Escalier d'accès (4 marches + limons latéraux)
  for (let s = 0; s < 4; s++) {
    addBox(chaletGroup, 3.1, 0.16, 0.44, matDeck, 0, wy - 0.14 - s * 0.14, -5.85 - s * 0.42);
  }

  // Garde-corps 100 % rattachés aux murs du chalet
  [-1, 1].forEach((side) => {
    const rx = side * 5.75;
    addBox(chaletGroup, 0.12, 0.94, 0.12, matBeam, rx, wy + 0.47, -5.55);
    addBox(chaletGroup, 0.12, 0.94, 0.12, matBeam, rx, wy + 0.47, -0.85);
    addBox(chaletGroup, 0.10, 0.09, 4.82, matBeam, rx, wy + 0.88, -3.2);
    addBox(chaletGroup, 0.06, 0.06, 4.74, matBeam, rx, wy + 0.45, -3.2);
    for (let bz = -4.95; bz <= -1.35; bz += 0.68) {
      addBox(chaletGroup, 0.06, 0.82, 0.06, matBeam, rx, wy + 0.44, bz);
    }

    const retCx = side * 5.15;
    addBox(chaletGroup, 1.24, 0.09, 0.10, matBeam, retCx, wy + 0.88, -0.85);
    addBox(chaletGroup, 1.24, 0.06, 0.06, matBeam, retCx, wy + 0.45, -0.85);
    addBox(chaletGroup, 0.06, 0.82, 0.06, matBeam, side * 5.15, wy + 0.44, -0.85);
  });

  [[-5.75, -1.65], [1.65, 5.75]].forEach(([x0, x1]) => {
    const cx = (x0 + x1) * 0.5;
    const w = x1 - x0;
    addBox(chaletGroup, w, 0.09, 0.10, matBeam, cx, wy + 0.88, -5.55);
    addBox(chaletGroup, w, 0.06, 0.06, matBeam, cx, wy + 0.45, -5.55);
    for (let bx = x0 + 0.52; bx <= x1 - 0.35; bx += 0.65) {
      addBox(chaletGroup, 0.06, 0.82, 0.06, matBeam, bx, wy + 0.44, -5.55);
    }
  });
  [-1.65, 1.65].forEach((sx) => {
    addBox(chaletGroup, 0.13, 0.96, 0.13, matBeam, sx, wy + 0.48, -5.55);
  });

  // -------------------------------------------------------------------------
  // 2. MURS DÉCOUPÉS (FAÇADE + FENÊTRES LATÉRALES PANORAMIQUES) & CHARPENTE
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

  // Murs latéraux découpés avec fenêtres panoramiques (z = 1.6..3.8, y = 0.9..2.15)
  [-4.5, 4.5].forEach((wx) => {
    const outSign = Math.sign(wx);
    addBox(chaletGroup, 0.24, 3.2, 2.4, matWallSide, wx, wy + 1.6, 0.4);
    addBox(chaletGroup, 0.24, 3.2, 2.6, matWallSide, wx, wy + 1.6, 5.1);
    addBox(chaletGroup, 0.24, 0.9, 2.2, matWallSide, wx, wy + 0.45, 2.7);
    addBox(chaletGroup, 0.24, 1.05, 2.2, matWallSide, wx, wy + 2.675, 2.7);

    // Cadre, meneaux, vitre, lueur nocturne & volets latéraux
    addBox(chaletGroup, 0.30, 0.08, 2.22, matBeam, wx, wy + 0.91, 2.7);
    addBox(chaletGroup, 0.30, 0.08, 2.22, matBeam, wx, wy + 2.15, 2.7);
    addBox(chaletGroup, 0.08, 1.24, 0.06, matBeam, wx, wy + 1.53, 2.7);
    addBox(chaletGroup, 0.08, 0.05, 2.16, matBeam, wx, wy + 1.53, 2.7);
    addBox(chaletGroup, 0.03, 1.18, 2.12, matGlass, wx, wy + 1.53, 2.7, false);

    const sideGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 1.14), matWindowGlow);
    sideGlow.rotation.y = outSign * Math.PI * 0.5;
    sideGlow.position.set(wx + outSign * 0.035, wy + 1.53, 2.7);
    chaletGroup.add(sideGlow);

    addBox(chaletGroup, 0.06, 1.22, 0.56, matShutter, wx + outSign * 0.16, wy + 1.53, 1.32);
    addBox(chaletGroup, 0.06, 1.22, 0.56, matShutter, wx + outSign * 0.16, wy + 1.53, 4.08);
    // Rideaux intérieurs doux
    addBox(chaletGroup, 0.06, 1.38, 0.36, matCurtain, wx - outSign * 0.16, wy + 1.52, 1.78, false);
    addBox(chaletGroup, 0.06, 1.38, 0.36, matCurtain, wx - outSign * 0.16, wy + 1.52, 3.62, false);
  });

  // Mur arrière
  addBox(chaletGroup, 9.0, 3.2, 0.24, matWallH, 0, wy + 1.6, 6.4);

  // Poteaux d'angle & sablières apparentes
  [[-4.55, -0.82], [4.55, -0.82], [-4.55, 6.42], [4.55, 6.42]].forEach(([px, pz]) => {
    addBox(chaletGroup, 0.28, 3.25, 0.28, matBeam, px, wy + 1.62, pz);
  });
  // Contrefiches obliques soutenant l'auvent avant
  [-4.55, 4.55].forEach((px) => {
    const brace = addBox(chaletGroup, 0.14, 1.15, 0.14, matBeam, px, wy + 2.78, -1.35);
    brace.rotation.x = Math.PI * 0.24;
  });

  // Fenêtres avant + volets + rideaux + jardinières fleuries + lueur nocturne
  const flColors = [0xf43f5e, 0xfbbf24, 0xfef08a, 0xfb7185, 0xffffff];
  [-2.55, 2.55].forEach((fx) => {
    addBox(chaletGroup, 1.92, 0.08, 0.3, matBeam, fx, wy + 0.91, -0.8);
    addBox(chaletGroup, 1.92, 0.08, 0.3, matBeam, fx, wy + 2.15, -0.8);
    addBox(chaletGroup, 0.06, 1.24, 0.08, matBeam, fx, wy + 1.53, -0.8);
    addBox(chaletGroup, 1.86, 0.05, 0.08, matBeam, fx, wy + 1.53, -0.8);
    addBox(chaletGroup, 1.82, 1.18, 0.03, matGlass, fx, wy + 1.53, -0.8, false);

    const frontGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.14), matWindowGlow);
    frontGlow.position.set(fx, wy + 1.53, -0.835);
    frontGlow.rotation.y = Math.PI;
    chaletGroup.add(frontGlow);

    addBox(chaletGroup, 0.55, 1.22, 0.06, matShutter, fx - 1.24, wy + 1.53, -0.96);
    addBox(chaletGroup, 0.55, 1.22, 0.06, matShutter, fx + 1.24, wy + 1.53, -0.96);
    // Rideaux intérieurs encadrant la vue
    addBox(chaletGroup, 0.34, 1.38, 0.06, matCurtain, fx - 0.78, wy + 1.52, -0.64, false);
    addBox(chaletGroup, 0.34, 1.38, 0.06, matCurtain, fx + 0.78, wy + 1.52, -0.64, false);

    addBox(chaletGroup, 1.65, 0.22, 0.26, matBeam, fx, wy + 0.78, -1.04);
    for (let f = 0; f < 5; f++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshStandardMaterial({ color: flColors[f], roughness: 0.65 })
      );
      fl.position.set(fx - 0.6 + f * 0.3, wy + 0.95, -1.04);
      chaletGroup.add(fl);
    }
  });

  // Pignons + toiture bardeaux + pannes saillantes + entraits intérieurs apparents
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
  const roofLen = Math.hypot(4.62, 2.45) + 1.45;
  [-1, 1].forEach((side) => {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(roofLen, 0.22, 10.7), matRoof);
    slope.position.set(
      side * (roofLen * 0.5 - 0.04) * Math.cos(roofPitch),
      wy + 5.74 - roofLen * 0.5 * Math.sin(roofPitch),
      2.35
    );
    slope.rotation.z = -side * roofPitch;
    slope.castShadow = true;
    slope.receiveShadow = true;
    chaletGroup.add(slope);

    // Pannes intermédiaires saillantes sous l'auvent avant
    [1.8, 3.6].forEach((px) => {
      const py = wy + 5.46 - px * Math.tan(roofPitch);
      addBox(chaletGroup, 0.20, 0.24, 10.9, matBeam, side * px, py, 2.35);
    });
  });
  // Poutre faîtière + entraits intérieurs
  addBox(chaletGroup, 0.28, 0.34, 11.1, matBeam, 0, wy + 5.56, 2.35);
  [0.8, 2.8, 4.8].forEach((ez) => {
    addBox(chaletGroup, 8.8, 0.20, 0.22, matBeam, 0, wy + 3.25, ez);
  });

  // Porte ouvrable + lanterne de porche en laiton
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
  // Ferrure et poignée laiton
  addBox(doorPivot, 0.08, 0.08, 0.18, matBrass, 1.12, 1.05, 0, false);
  addBox(doorPivot, 0.82, 0.05, 0.12, matIron, 0.45, 0.45, 0, false);
  addBox(doorPivot, 0.82, 0.05, 0.12, matIron, 0.45, 1.75, 0, false);
  regInteract(doorMesh, { interactType: 'door', label: '🚪 Ouvrir / Fermer la porte [Clic / F]' });

  // Lanterne de porche chaleureuse à droite de la porte
  const matLanternGlow = new THREE.MeshStandardMaterial({
    color: 0xffe8b0,
    emissive: 0xffa838,
    emissiveIntensity: 2.2,
    roughness: 0.2
  });
  addBox(chaletGroup, 0.08, 0.08, 0.26, matIron, 0.96, wy + 2.08, -1.04, false);
  addBox(chaletGroup, 0.20, 0.28, 0.20, matLanternGlow, 0.96, wy + 1.88, -1.14, false);
  addBox(chaletGroup, 0.25, 0.06, 0.25, matIron, 0.96, wy + 2.04, -1.14, false);
  addBox(chaletGroup, 0.24, 0.05, 0.24, matIron, 0.96, wy + 1.72, -1.14, false);

  // Bûcher de bois coupé empilé sous l'auvent à gauche de la façade
  const woodRack = new THREE.Group();
  woodRack.position.set(-4.05, wy, -1.42);
  chaletGroup.add(woodRack);
  addBox(woodRack, 1.38, 0.06, 0.56, matBeam, 0, 0.04, 0);
  addBox(woodRack, 0.06, 0.92, 0.54, matBeam, -0.66, 0.48, 0);
  addBox(woodRack, 0.06, 0.92, 0.54, matBeam, 0.66, 0.48, 0);
  const logGeo = new THREE.CylinderGeometry(0.075, 0.08, 0.52, 7);
  logGeo.rotateX(Math.PI / 2);
  const matLogEnd = new THREE.MeshStandardMaterial({ color: 0xcfa06d, roughness: 0.88 });
  for (let row = 0; row < 5; row++) {
    const count = 6 - (row % 2);
    for (let col = 0; col < count; col++) {
      const log = new THREE.Mesh(logGeo, col % 2 === 0 ? matBeam : matLogEnd);
      log.position.set(-0.46 + col * 0.18 + (row % 2) * 0.09, 0.14 + row * 0.145, 0);
      log.castShadow = true;
      woodRack.add(log);
    }
  }

  // -------------------------------------------------------------------------
  // 3. INTÉRIEUR COSY : TAPIS, CHEMINÉE, TABLEAU, SUSPENSION, BIBLIOTHÈQUE
  // -------------------------------------------------------------------------
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 3.1),
    new THREE.MeshStandardMaterial({ map: createRugTexture(), roughness: 0.95 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, wy + 0.015, 2.6);
  rug.receiveShadow = true;
  chaletGroup.add(rug);

  // Suspension lumineuse accrochée à la poutre centrale
  addBox(chaletGroup, 0.04, 1.15, 0.04, matIron, 0, wy + 3.9, 2.8, false);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.28, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.7, side: THREE.DoubleSide })
  );
  shade.position.set(0, wy + 3.25, 2.8);
  chaletGroup.add(shade);
  const pendantBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), matLanternGlow);
  pendantBulb.position.set(0, wy + 3.16, 2.8);
  chaletGroup.add(pendantBulb);
  const interiorLight = new THREE.PointLight(0xffb86b, 2.0, 13, 1.4);
  interiorLight.position.set(0, wy + 2.95, 2.8);
  chaletGroup.add(interiorLight);

  // Cheminée creuse en U + manteau + tableau alpin encadré
  const matChimStone = getPropMat('stone', 1.2, 1.6, 0.9, 0.055);
  addBox(chaletGroup, 2.5, 0.18, 1.15, matChimStone, 0, wy + 0.09, 5.7);
  addBox(chaletGroup, 0.45, 1.35, 1.0, matChimStone, -0.92, wy + 0.85, 5.75);
  addBox(chaletGroup, 0.45, 1.35, 1.0, matChimStone, 0.92, wy + 0.85, 5.75);
  addBox(chaletGroup, 1.4, 1.35, 0.14, matBrick, 0, wy + 0.85, 6.22);
  addBox(chaletGroup, 2.68, 0.16, 1.14, matBeam, 0, wy + 1.6, 5.72);
  addBox(chaletGroup, 1.85, 2.2, 0.92, matChimStone, 0, wy + 2.78, 5.78);
  addBox(chaletGroup, 0.95, 2.6, 0.95, matChimStone, 0, wy + 5.8, 5.78);

  // Tableau paysager alpin encadré sur la hotte
  addBox(chaletGroup, 1.34, 0.88, 0.06, matBeam, 0, wy + 2.38, 5.30, false);
  const painting = new THREE.Mesh(
    new THREE.PlaneGeometry(1.20, 0.74),
    new THREE.MeshStandardMaterial({ map: createPaintingTexture(), roughness: 0.72 })
  );
  painting.position.set(0, wy + 2.38, 5.265);
  painting.rotation.y = Math.PI;
  chaletGroup.add(painting);

  // Foyer cheminée + flammes HDR (déclenchent un Bloom chaud !)
  const hearthFlames = new THREE.Group();
  hearthFlames.position.set(0, wy + 0.24, 5.78);
  chaletGroup.add(hearthFlames);
  addBox(hearthFlames, 0.75, 0.12, 0.14, matBeam, 0, 0.04, 0, false).rotation.y = 0.22;
  addBox(hearthFlames, 0.68, 0.12, 0.14, matBeam, 0.05, 0.10, -0.03, false).rotation.y = -0.35;
  const matFlameOut = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.72, 0.12) });
  const matFlameIn = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.1, 0.55) });
  const hf1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 8), matFlameOut);
  hf1.position.set(0, 0.34, 0);
  hearthFlames.add(hf1);
  const hf2 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 7), matFlameIn);
  hf2.position.set(0.03, 0.28, 0.02);
  hearthFlames.add(hf2);
  const hearthGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff8c32,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  hearthGlow.position.set(0, 0.38, 0);
  hearthGlow.scale.set(1.4, 1.4, 1);
  hearthFlames.add(hearthGlow);
  hearthLight.position.set(0, wy + 0.95, 5.15);
  chaletGroup.add(hearthLight);

  // Canapé + plaid + coussins
  const sofaMesh = addBox(chaletGroup, 2.6, 0.45, 0.95, matSofa, 0, wy + 0.24, 2.35);
  addBox(chaletGroup, 2.6, 0.65, 0.22, matSofa, 0, wy + 0.68, 1.98);
  addBox(chaletGroup, 0.22, 0.55, 0.95, matSofa, -1.2, wy + 0.52, 2.35);
  addBox(chaletGroup, 0.22, 0.55, 0.95, matSofa, 1.2, wy + 0.52, 2.35);
  addBox(chaletGroup, 0.76, 0.14, 0.82, matPlaid, 0.68, wy + 0.48, 2.42, false);
  addBox(chaletGroup, 0.45, 0.36, 0.16, matCushion, -0.78, wy + 0.62, 2.2);
  addBox(chaletGroup, 0.45, 0.36, 0.16, matCushion, 0.78, wy + 0.62, 2.2);
  regInteract(sofaMesh, {
    interactType: 'sit',
    seatPos: new THREE.Vector3(0, wy + 1.18, 2.42),
    seatYaw: Math.PI,
    seatMsg: 'Installé sur le canapé face à la cheminée (Espace pour se lever)',
    label: "🛋️ S'asseoir sur le canapé [Clic / F]"
  });

  // Bibliothèque alpine contre le mur gauche (z = 4.9)
  const shelfG = new THREE.Group();
  shelfG.position.set(-4.12, wy, 4.95);
  chaletGroup.add(shelfG);
  addBox(shelfG, 0.38, 1.85, 1.35, matBeam, 0, 0.92, 0);
  const bookCols = [0x9b2c2c, 0x2b6cb0, 0x2f855a, 0xd69e2e, 0x6b46c1, 0xc05621];
  [0.42, 0.92, 1.42].forEach((sy, rIdx) => {
    addBox(shelfG, 0.34, 0.04, 1.26, matWallH, 0.02, sy, 0, false);
    for (let b = 0; b < 7; b++) {
      const bh = 0.22 + ((b + rIdx) % 3) * 0.04;
      const bm = new THREE.MeshStandardMaterial({ color: bookCols[(b + rIdx * 2) % bookCols.length], roughness: 0.8 });
      addBox(shelfG, 0.22, bh, 0.09, bm, 0.05, sy + 0.02 + bh * 0.5, -0.45 + b * 0.14, false);
    }
  });

  // Table basse + tasse fumante
  addBox(chaletGroup, 1.35, 0.08, 0.72, matBeam, 0, wy + 0.46, 3.65);
  [[-0.55, -0.26], [0.55, -0.26], [-0.55, 0.26], [0.55, 0.26]].forEach(([lx, lz]) => {
    addBox(chaletGroup, 0.08, 0.44, 0.08, matBeam, lx, wy + 0.22, 3.65 + lz);
  });
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.30 });
  const innerMug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 12), mugMat);
  innerMug.position.set(0.22, wy + 0.56, 3.62);
  chaletGroup.add(innerMug);
  regInteract(innerMug, {
    interactType: 'coffee',
    label: '☕ Prendre une gorgée de café chaud [Clic / F]'
  });

  // Fauteuils terrasse confortables (accoudoirs + coussins) + table café
  [-3.4, -1.9].forEach((cx, i) => {
    const ch = addBox(chaletGroup, 0.82, 0.42, 0.82, matWallH, cx, wy + 0.22, -3.55);
    addBox(chaletGroup, 0.82, 0.75, 0.12, matWallH, cx, wy + 0.68, -3.18);
    addBox(chaletGroup, 0.10, 0.22, 0.76, matBeam, cx - 0.38, wy + 0.52, -3.55);
    addBox(chaletGroup, 0.10, 0.22, 0.76, matBeam, cx + 0.38, wy + 0.52, -3.55);
    addBox(chaletGroup, 0.68, 0.09, 0.66, matCushion, cx, wy + 0.47, -3.56, false);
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

  // Guirlande guinguette sur câble courbé (CatmullRomCurve3) + ampoules HDR
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe9b5,
    emissive: 0xffb347,
    emissiveIntensity: 2.4,
    roughness: 0.2
  });
  const stringLight = new THREE.PointLight(0xffc978, 1.5, 16, 1.4);
  stringLight.position.set(0, wy + 2.8, -2.1);
  chaletGroup.add(stringLight);

  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.5, wy + 3.16, -1.25),
    new THREE.Vector3(-2.25, wy + 2.94, -1.25),
    new THREE.Vector3(0.0, wy + 3.12, -1.25),
    new THREE.Vector3(2.25, wy + 2.94, -1.25),
    new THREE.Vector3(4.5, wy + 3.16, -1.25)
  ]);
  const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 32, 0.015, 6, false), matIron);
  chaletGroup.add(wireMesh);
  for (let i = 0; i <= 12; i++) {
    const pt = wireCurve.getPoint(i / 12);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), bulbMat);
    b.position.set(pt.x, pt.y - 0.075, pt.z);
    chaletGroup.add(b);
  }
  const stringHit = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 0.55, 0.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  stringHit.position.set(0, wy + 3.0, -1.25);
  chaletGroup.add(stringHit);
  regInteract(stringHit, {
    interactType: 'lights',
    label: '💡 Allumer / Éteindre la guirlande [Clic / F]'
  });

  // -------------------------------------------------------------------------
  // 4. BOUSSOLE DU TEMPS (ASTROLABE 3D GRAVÉ À 3 ANNEAUX & ORBES HDR)
  // -------------------------------------------------------------------------
  const compassGroup = new THREE.Group();
  compassGroup.position.set(4.1, wy, -4.2);
  chaletGroup.add(compassGroup);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.94, 14), matStoneBase);
  ped.position.y = 0.47;
  ped.castShadow = true;
  compassGroup.add(ped);
  const brassCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.08, 16), matBrass);
  brassCap.position.y = 0.97;
  compassGroup.add(brassCap);

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.026, 14, 36), matBrass);
  ringOuter.position.y = 1.28;
  ringOuter.rotation.x = Math.PI * 0.14;
  compassGroup.add(ringOuter);

  const ringMeridian = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.016, 10, 32), matBrass);
  ringMeridian.position.y = 1.28;
  ringMeridian.rotation.y = Math.PI * 0.5;
  compassGroup.add(ringMeridian);

  const compassDial = new THREE.Group();
  compassDial.position.y = 1.28;
  compassGroup.add(compassDial);
  compassDial.add(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 12, 32), matBrass));

  const compassSunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 14, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.85, 0.65) })
  );
  compassSunOrb.position.set(0, 0.28, 0);
  compassDial.add(compassSunOrb);

  const compassMoonOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 14, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.65, 2.3) })
  );
  compassMoonOrb.position.set(0, -0.28, 0);
  compassDial.add(compassMoonOrb);

  const compassHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  compassHit.position.y = 1.26;
  compassGroup.add(compassHit);
  regInteract(compassHit, {
    interactType: 'compass',
    label: "🧭 Boussole du Temps · Clic ou Molette pour changer l'heure"
  });

  // -------------------------------------------------------------------------
  // 5. FEU DE CAMP, BÛCHES-SIÈGES, BELVÉDÈRE, LONGUE-VUE & LANTERNE SENTIER
  // -------------------------------------------------------------------------
  const firePos = new THREE.Vector3(8.8, getTerrainHeight(8.8, -8.2), -8.2);
  const campGroup = new THREE.Group();
  campGroup.position.copy(firePos);
  scene.add(campGroup);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.23, 0), rockMat);
    st.position.set(Math.cos(a) * 0.88, 0.12, Math.sin(a) * 0.88);
    st.scale.set(1.2, 0.7, 1.0);
    st.castShadow = true;
    campGroup.add(st);
  }
  // Lit de braises incandescentes
  const emberBed = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.42, 0.08) })
  );
  emberBed.rotation.x = -Math.PI / 2;
  emberBed.position.y = 0.04;
  campGroup.add(emberBed);

  for (let i = 0; i < 4; i++) {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.05, 7), matBeam);
    lg.position.y = 0.2;
    lg.rotation.z = Math.PI * 0.36;
    lg.rotation.y = (i / 4) * Math.PI;
    campGroup.add(lg);
  }

  const campFlames = new THREE.Group();
  campGroup.add(campFlames);
  const cfOuter = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.90, 8), matFlameOut);
  cfOuter.position.y = 0.47;
  campFlames.add(cfOuter);
  const cfInner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.58, 7), matFlameIn);
  cfInner.position.y = 0.39;
  campFlames.add(cfInner);
  const campGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff8c32,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  campGlow.position.set(0, 0.55, 0);
  campGlow.scale.set(2.1, 2.1, 1);
  campFlames.add(campGlow);
    label: '🔥 Allumer / Éteindre le feu de camp [Clic / F]'
  });

  // 3 bûches-sièges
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

  // Lanterne de sentier jalonnant le chemin vers le Belvédère
  const postX = -6.8;
  const postZ = -12.4;
  const postY = getTerrainHeight(postX, postZ);
  const postGroup = new THREE.Group();
  postGroup.position.set(postX, postY, postZ);
  scene.add(postGroup);
  addBox(postGroup, 0.14, 1.75, 0.14, matBeam, 0, 0.87, 0);
  addBox(postGroup, 0.10, 0.10, 0.52, matBeam, 0, 1.66, 0.20);
  addBox(postGroup, 0.18, 0.26, 0.18, matLanternGlow, 0, 1.42, 0.38, false);
  addBox(postGroup, 0.24, 0.05, 0.24, matIron, 0, 1.56, 0.38, false);
  const trailLight = new THREE.PointLight(0xffb454, 1.4, 12, 1.5);
  trailLight.position.set(0, 1.38, 0.38);
  postGroup.add(trailLight);

  // Banc du Belvédère + dossier rustique
  const benchX = -13.5;
  const benchZ = -16.5;
  const benchY = getTerrainHeight(benchX, benchZ);
  const benchGroup = new THREE.Group();
  benchGroup.position.set(benchX, benchY, benchZ);
  benchGroup.rotation.y = 0.28;
  scene.add(benchGroup);
  const benchSeat = addBox(benchGroup, 1.9, 0.12, 0.52, matWallH, 0, 0.48, 0, true);
  addBox(benchGroup, 1.9, 0.26, 0.09, matWallH, 0, 0.86, 0.24, true);
  addBox(benchGroup, 0.14, 0.92, 0.14, matBeam, -0.76, 0.46, 0.20, true);
  addBox(benchGroup, 0.14, 0.92, 0.14, matBeam, 0.76, 0.46, 0.20, true);
  addBox(benchGroup, 0.14, 0.48, 0.44, matBeam, -0.72, 0.24, 0, true);
  addBox(benchGroup, 0.14, 0.48, 0.44, matBeam, 0.72, 0.24, 0, true);
  regInteract(benchSeat, {
    interactType: 'sit',
    seatPos: new THREE.Vector3(benchX, benchY + 1.25, benchZ),
    seatYaw: 0.28,
    seatMsg: 'Pause contemplation au Belvédère (Espace pour se lever)',
    label: "🪑 S'asseoir au Belvédère [Clic / F]"
  });

  // Longue-vue en laiton sur trépied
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
  const teleTube = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.06, 0.88, 16), matBrass);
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
  // 6. FUMÉES VOLUMÉTRIQUES, BRAISES VOLANTES HDR & VAPEUR DES TASSES DE CAFÉ
  // -------------------------------------------------------------------------
  function createSmokeSystem(origin, count, scaleBase, maxOpacity = 0.34, riseMult = 1.0) {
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
        life: 3.4 + Math.random() * 1.4,
        drift: (Math.random() - 0.5) * 0.35
      });
    }
    return { origin: origin.clone(), puffs, scaleBase, maxOpacity, riseMult, enabled: true };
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
        sys.origin.x + t * t * (0.4 + wind * 3.8) * sys.riseMult + Math.sin(elapsed * 0.9 + p.drift * 10) * 0.22 * t * sys.riseMult,
        sys.origin.y + t * (3.5 + sys.scaleBase * 1.8) * sys.riseMult,
        sys.origin.z + t * p.drift * 2.0 * sys.riseMult
      );
      const s = sys.scaleBase * (0.55 + t * 2.5);
      p.sp.scale.set(s, s, 1);
      p.sp.material.color.copy(cSmokeTint);
      p.sp.material.opacity = Math.sin(t * Math.PI) * sys.maxOpacity * (1 - t * 0.35);
    });
  }

  const chimneySmoke = createSmokeSystem(new THREE.Vector3(0, wy + 7.15, 5.78), 16, 1.05, 0.34, 1.0);
  const campSmoke = createSmokeSystem(new THREE.Vector3(firePos.x, firePos.y + 0.95, firePos.z), 12, 0.72, 0.30, 0.95);
  const coffeeSteam1 = createSmokeSystem(new THREE.Vector3(-2.65, wy + 0.56, -3.75), 4, 0.14, 0.22, 0.16);
  const coffeeSteam2 = createSmokeSystem(new THREE.Vector3(0.22, wy + 0.64, 3.62), 4, 0.14, 0.22, 0.16);

  // Braises lumineuses volantes (camp fire) qui scintillent dans le Bloom
  const emberCount = 26;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberMeta = [];
  for (let i = 0; i < emberCount; i++) {
    emberMeta.push({ age: Math.random() * 2.8, life: 1.8 + Math.random() * 1.4, phase: Math.random() * 6.28 });
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  const emberMat = new THREE.PointsMaterial({
    map: glowTex,
    color: new THREE.Color(2.6, 1.15, 0.25),
    size: 0.22,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const campEmbers = new THREE.Points(emberGeo, emberMat);
  scene.add(campEmbers);

  function setDoorOpen(v) {
    state.isDoorOpen = Boolean(v);
  }
  function setHearthOn(v) {
    state.isHearthOn = Boolean(v);
    hearthFlames.visible = state.isHearthOn;
    // On ne met JAMAIS light.visible = false pour éviter tout recompile WebGL des avatars !
    if (!state.isHearthOn) hearthLight.intensity = 0;
    chimneySmoke.enabled = state.isHearthOn;
  }
  function setFireOn(v) {
    state.isFireOn = Boolean(v);
    campFlames.visible = state.isFireOn;
    if (!state.isFireOn) campLight.intensity = 0;
    emberBed.visible = state.isFireOn;
    campEmbers.visible = state.isFireOn;
    campSmoke.enabled = state.isFireOn;
  }
  function setLightsOn(v) {
    state.areLightsOn = Boolean(v);
  }

  function update(dt, elapsed, wind, nightFactor, sunAngle) {
    doorAngle = lerp(doorAngle, state.isDoorOpen ? -Math.PI * 0.56 : 0, Math.min(1, dt * 6));
    doorPivot.rotation.y = doorAngle;

    // Éclairages chaleureux adaptés à la tombée du jour
    const lightsFactor = state.areLightsOn ? 1 : 0;
    bulbMat.emissiveIntensity = lightsFactor * lerp(0.85, 3.0, nightFactor);
    stringLight.intensity = lightsFactor * lerp(0.55, 2.8, nightFactor);
    matLanternGlow.emissiveIntensity = lerp(0.8, 2.8, nightFactor);
    interiorLight.intensity = lerp(0.9, 2.8, nightFactor) * (state.areLightsOn || state.isHearthOn ? 1 : 0.2);
    trailLight.intensity = lerp(0.25, 2.1, nightFactor);

    // Fenêtres dorées la nuit (effet chalet chaleureux depuis toute la montagne !)
    const warmWindow = nightFactor * (state.areLightsOn || state.isHearthOn ? 1 : 0.25);
    matWindowGlow.opacity = warmWindow * 0.42;
    matWindowGlow.emissiveIntensity = warmWindow * 1.9;

    // Rotation douce de l'Astrolabe (Boussole du Temps)
    compassDial.rotation.z = -sunAngle + Math.PI * 0.5;
    ringMeridian.rotation.y = Math.PI * 0.5 + Math.sin(elapsed * 0.35) * 0.08;

    updateSmoke(chimneySmoke, dt, elapsed, wind, nightFactor);
    updateSmoke(campSmoke, dt, elapsed, wind, nightFactor);
    updateSmoke(coffeeSteam1, dt, elapsed, wind * 0.3, nightFactor);
    updateSmoke(coffeeSteam2, dt, elapsed, 0.08, nightFactor);

    // Braises montantes au-dessus du feu de camp
    if (state.isFireOn) {
      const ep = campEmbers.geometry.attributes.position;
      for (let i = 0; i < emberCount; i++) {
        const em = emberMeta[i];
        em.age += dt;
        if (em.age > em.life) em.age = 0;
        const t = em.age / em.life;
        ep.setXYZ(
          i,
          firePos.x + Math.sin(elapsed * 2.8 + em.phase) * 0.32 * t + t * t * wind * 1.8,
          firePos.y + 0.42 + t * 3.4,
          firePos.z + Math.cos(elapsed * 2.3 + em.phase) * 0.32 * t
        );
      }
      ep.needsUpdate = true;
    }

    const flk = 0.9 + Math.sin(elapsed * 13) * 0.09 + Math.cos(elapsed * 21) * 0.06;
    if (state.isHearthOn) {
      hf1.scale.set(1, flk, 1);
      hf2.scale.set(1, flk * 1.08, 1);
      hearthLight.intensity = 3.4 + flk * 0.95;
    } else {
      hearthLight.intensity = 0;
    }
    if (state.isFireOn) {
      cfOuter.scale.set(1, flk, 1);
      cfInner.scale.set(1, flk * 1.1, 1);
      campLight.intensity = 3.1 + flk * 0.95;
    } else {
      campLight.intensity = 0;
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
