import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import { makeWoodPlankTex, makeBillboardTex, makeSignSprite } from "./map_builder.js";

export function buildNoreMap(B) {
  const {
    scene, heightFn, mats, colliders, worldMeshes, animatedProps,
    addBoxSpot, pushNode, linkNodes, addBox, addSlopedFenceZ, addSlopedFenceX,
    addRockRidgeX, addRockRidgeZ, addStairsWithNav, addLadderWithNav,
    buildPasserelleMazamet, addNaturalDoor, addBarricade, addStation,
    addLamp, addPineTree, addBoulder, addTrailPost
  } = B;

  const {
    plankMat, darkWoodMat, stoneWallMat, darkMetalMat, galvaSteelMat, cableMat,
    windowGlowMat, leafSnow, trunkMat, rockMat, darkRockMat,
    redPaintMat, brightRedMat, whiteMat
  } = mats;

  const chaletWoodMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#7c4a21", "#4b2b11", 2) });
  const slateRoofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const warmBulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const skyAccentMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // =========================================================
  // 1. TORRENT DE L'ARNETTE, RAPIDES & ROCHERS DE RIVIÈRE
  // =========================================================
  const waterMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.64 });
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 21.5), waterMat);
  stream.rotation.x = -Math.PI / 2;
  stream.position.set(14.0, -1.78, -12.0);
  scene.add(stream);

  // Rochers décoratifs dans le lit du torrent
  [[12.2, -7.2, 0.75], [15.8, -10.5, 0.85], [12.4, -15.8, 0.80], [15.5, -19.2, 0.70]].forEach(([rx, rz, rr]) => {
    const rMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), darkRockMat);
    rMesh.position.set(rx, -1.85, rz);
    rMesh.scale.set(1.3, 0.65, 1.1);
    scene.add(rMesh);
  });

  const foamBars = [];
  for (let i = 0; i < 6; i++) {
    const fb = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.35),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55 })
    );
    fb.rotation.x = -Math.PI / 2;
    fb.position.set(14.0 + (i % 2 === 0 ? -0.9 : 0.9), -1.74, -20.0 + i * 3.4);
    scene.add(fb);
    foamBars.push(fb);
  }
  let waterT = 0;
  animatedProps.push((dt) => {
    waterT += dt * 3.0;
    waterMat.opacity = 0.56 + Math.sin(waterT) * 0.08;
    foamBars.forEach((fb) => {
      fb.position.z += dt * 2.4;
      if (fb.position.z > -2.5) fb.position.z = -21.5;
    });
  });

  // =========================================================
  // 2. ENCEINTE ALPINE, SECTEURS, PORTES & BARRICADES
  // =========================================================
  addSlopedFenceZ(24, -32, -23.5, trunkMat, chaletWoodMat);
  addSlopedFenceZ(24, -20.5, -5.5, trunkMat, chaletWoodMat);
  addSlopedFenceZ(24, -2.5, 16.5, trunkMat, chaletWoodMat);
  addSlopedFenceZ(24, 19.5, 32, trunkMat, chaletWoodMat);
  addSlopedFenceZ(-26, -32, 12.5, trunkMat, chaletWoodMat);
  addSlopedFenceZ(-26, 15.5, 32, trunkMat, chaletWoodMat);
  addSlopedFenceX(-32, -26, -11.5, trunkMat, chaletWoodMat);
  addSlopedFenceX(-32, -8.5, 24, trunkMat, chaletWoodMat);
  addSlopedFenceX(32, -26, 12.5, trunkMat, chaletWoodMat);
  addSlopedFenceX(32, 15.5, 24, trunkMat, chaletWoodMat);

  addSlopedFenceZ(4, -32, -17.2, trunkMat, chaletWoodMat);
  addSlopedFenceZ(4, -10.8, 0, trunkMat, chaletWoodMat);
  addRockRidgeZ(4, 0, 6, rockMat, true);
  addSlopedFenceZ(4, 6, 10.8, trunkMat, chaletWoodMat);
  addSlopedFenceZ(4, 17.2, 32, trunkMat, chaletWoodMat);
  addSlopedFenceX(6, 4, 10.8, trunkMat, chaletWoodMat);
  addSlopedFenceX(6, 17.2, 24, trunkMat, chaletWoodMat);
  addRockRidgeX(0, -26, 4, rockMat, true);

  addNaturalDoor({ id: "door_w", name: "Troncs — Croix de Prat",   cost: 750,  x: -14.0, z: 4.0,  w: 6.4, d: 1.4, zone: "croix", style: "logs" });
  addNaturalDoor({ id: "door_e", name: "Barrière — Combe Mazamet", cost: 1000, x: 6.0,   z: 14.0, w: 1.4, d: 6.4, zone: "combe", style: "onf" });
  addNaturalDoor({ id: "door_n", name: "Éboulement — Pic de Nore", cost: 1500, x: 14.0,  z: 4.0,  w: 6.4, d: 1.4, zone: "nore",  style: "rocks" });

  addBarricade("bar_1", -22, 24,  "z", -1, "start", "n_s_sw",   stoneWallMat);
  addBarricade("bar_2", -4,  24,  "z", -1, "start", "n_s_se",   stoneWallMat);
  addBarricade("bar_3", -32, -10, "x", 1,  "croix", "n_c_bar",  stoneWallMat);
  addBarricade("bar_4", 32,  14,  "x", -1, "combe", "n_p_bar1", stoneWallMat);
  addBarricade("bar_5", 18,  24,  "z", -1, "combe", "n_p_bar2", stoneWallMat);
  addBarricade("bar_6", 14,  -26, "z", 1,  "nore",  "n_n_bar",  stoneWallMat);

  // =========================================================
  // 3. SECTEUR START : 🦌 CHALET "LA GACHAL" REFONDU & PROPRE
  // =========================================================
  const gY = 0.65;
  const bY = gY + 3.6; // 4.25
  const rY = bY + 3.0; // 7.25

  // Soubassement pierre + parquet bois chaleureux à l'intérieur
  addBox(-15.0, gY - 2.0, 12.0, 10.6, 2.02, 8.6, stoneWallMat, { isStep: true });
  addBox(-15.0, gY - 0.04, 12.0, 9.6, 0.06, 7.6, plankMat, { solid: false, raycast: false });

  // Murs rez-de-chaussée (2 larges entrées 3,6m : Sud & Est)
  addBox(-18.4, gY, 16, 3.2, 3.5, 0.45, chaletWoodMat);
  addBox(-11.6, gY, 16, 3.2, 3.5, 0.45, chaletWoodMat);
  addBox(-15.0, gY + 2.75, 16, 3.6, 0.75, 0.45, chaletWoodMat);
  addBox(-15.0, gY, 8, 10.0, 3.5, 0.45, chaletWoodMat);
  addBox(-20.0, gY, 12, 0.45, 3.5, 8.0, chaletWoodMat);
  addBox(-10.0, gY, 9.1, 0.45, 3.5, 2.2, chaletWoodMat);
  addBox(-10.0, gY, 14.9, 0.45, 3.5, 2.2, chaletWoodMat);
  addBox(-10.0, gY + 2.75, 12, 0.45, 0.75, 3.6, chaletWoodMat);

  // Poutres d'angle en rondins sombres + soubassement pierre visible
  [[-20.1, 7.9], [-9.9, 7.9], [-20.1, 16.1], [-9.9, 16.1]].forEach(([px, pz]) => {
    addBox(px, gY, pz, 0.34, 3.55, 0.34, darkWoodMat, { solid: false, raycast: false });
  });

  // Auvent d'entrée Sud enneigé + lanterne accueillante
  addBox(-15.0, gY + 2.95, 16.85, 4.2, 0.16, 1.4, slateRoofMat, { solid: false, raycast: false });
  addBox(-15.0, gY + 3.10, 16.85, 4.1, 0.08, 1.32, leafSnow, { solid: false, raycast: false });
  [-16.85, -13.15].forEach((px) => {
    addBox(px, gY, 17.35, 0.20, 2.95, 0.20, darkWoodMat, { solid: false, raycast: false });
  });
  addBox(-13.35, gY + 2.45, 16.32, 0.24, 0.32, 0.24, warmBulbMat, { solid: false, raycast: false });

  // Râtelier à bâtons de trail / skis contre la façade Sud-Ouest
  addBox(-18.6, gY + 0.02, 16.45, 1.3, 0.14, 0.34, darkWoodMat, { solid: false, raycast: false });
  for (let i = 0; i < 4; i++) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.65, 5), i % 2 === 0 ? skyAccentMat : redPaintMat);
    pole.position.set(-19.0 + i * 0.26, gY + 0.85, 16.40);
    pole.rotation.x = -0.14;
    scene.add(pole);
  }

  // Cheminée pierre PROPREMENT intégrée au mur Nord (-16.6, 8.95) -> monte DANS le refuge supérieur sans gêner le balcon !
  addBox(-16.6, gY, 8.95, 1.6, 3.5, 1.3, stoneWallMat);
  addBox(-16.6, gY + 0.32, 9.62, 0.92, 0.85, 0.14, emberMat, { solid: false, raycast: false });
  addBox(-16.6, gY + 1.32, 9.65, 1.72, 0.16, 0.24, darkWoodMat, { solid: false, raycast: false });
  // Bûches dans le foyer
  addBox(-16.6, gY + 0.35, 9.52, 0.65, 0.14, 0.14, darkWoodMat, { solid: false, raycast: false, rotY: 0.25 });
  // Souche de cheminée qui sort proprement du toit supérieur (solide) + fumée animée
  addBox(-16.6, rY, 8.95, 0.95, 2.35, 0.95, stoneWallMat);
  addBox(-16.6, rY + 2.35, 8.95, 1.12, 0.14, 1.12, slateRoofMat, { solid: false, raycast: false });
  const smokePuffs = [];
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.32 })
    );
    sp.position.set(-16.6, rY + 2.65 + i * 1.1, 8.95);
    scene.add(sp);
    smokePuffs.push({ m: sp, phase: i * 0.25 });
  }
  animatedProps.push((dt) => {
    smokePuffs.forEach((p) => {
      p.phase = (p.phase + dt * 0.28) % 1;
      p.m.position.y = rY + 2.55 + p.phase * 4.5;
      p.m.position.x = -16.6 + Math.sin(p.phase * 5) * 0.45;
      p.m.scale.setScalar(0.7 + p.phase * 1.1);
      p.m.material.opacity = 0.35 * (1 - p.phase);
    });
  });

  // Fenêtres à croisillons + volets en bois + réserve de bûches au Nord
  [[-18.4, 16.25, true], [-11.6, 16.25, true], [-9.74, 14.9, false], [-9.74, 9.1, false]].forEach(([wx, wz, isZ]) => {
    addBox(wx, gY + 1.4, wz, isZ ? 1.2 : 0.08, 1.05, isZ ? 0.08 : 1.2, windowGlowMat, { solid: false, raycast: false });
    addBox(wx, gY + 1.88, wz, isZ ? 1.26 : 0.11, 0.08, isZ ? 0.11 : 1.26, darkWoodMat, { solid: false, raycast: false });
    addBox(wx, gY + 1.4, wz, isZ ? 0.08 : 0.11, 1.08, isZ ? 0.11 : 0.08, darkWoodMat, { solid: false, raycast: false });
    // Volets ouverts de chaque côté
    [-0.82, 0.82].forEach((off) => {
      addBox(
        isZ ? wx + off : wx,
        gY + 1.38,
        isZ ? wz : wz + off,
        isZ ? 0.36 : 0.08, 1.10, isZ ? 0.08 : 0.36,
        darkWoodMat, { solid: false, raycast: false }
      );
    });
  });
  addBox(-14.5, gY, 7.35, 2.8, 0.85, 0.72, trunkMat);

  // Balcon panoramique (bY = 4.25) + palier escalier Ouest flush (zéro fente !)
  addBox(-14.8, bY - 0.35, 12.2, 11.0, 0.35, 9.6, chaletWoodMat, { isStep: true });
  addBox(-21.8, bY - 0.35, 8.8, 3.1, 0.35, 2.8, chaletWoodMat, { isStep: true });
  [[-23.2, 7.55], [-23.2, 10.05], [-9.45, 7.55], [-9.45, 16.8]].forEach(([px, pz]) => {
    addBox(px, gY - 0.4, pz, 0.28, bY - gY + 0.05, 0.28, trunkMat, { solid: false, raycast: false });
  });

  // Rambardes du balcon (passage Ouest 100% libre + coin Sud-Est ouvert pour sauter en urgence)
  addBox(-20.25, bY, 13.7, 0.20, 0.90, 6.4, plankMat);
  addBox(-16.3, bY, 7.5, 14.1, 0.90, 0.20, plankMat);
  addBox(-23.35, bY, 8.85, 0.20, 0.90, 2.7, plankMat);
  addBox(-16.2, bY, 16.9, 8.1, 0.90, 0.20, plankMat);
  addBox(-9.35, bY, 10.35, 0.20, 0.90, 5.7, plankMat);

  // Guirlande lumineuse chaleureuse le long du balcon Sud & Est
  for (let gx = -19.6; gx <= -12.6; gx += 1.4) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), warmBulbMat);
    bulb.position.set(gx, bY + 0.96, 16.92);
    scene.add(bulb);
  }
  for (let gz = 8.0; gz <= 12.8; gz += 1.2) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), warmBulbMat);
    bulb.position.set(-9.32, bY + 0.96, gz);
    scene.add(bulb);
  }

  // Refuge supérieur aligné au Nord (x: -17.4..-12.6, z: 8.2..12.4) -> couloirs Ouest 2,8m & Sud 4,4m !
  addBox(-15.0, bY, 10.3, 4.8, 2.70, 4.2, chaletWoodMat);
  addBox(-15.0, bY + 1.15, 12.44, 1.6, 0.95, 0.08, windowGlowMat, { solid: false, raycast: false });
  addBox(-15.0, bY + 1.60, 12.46, 1.66, 0.08, 0.10, darkWoodMat, { solid: false, raycast: false });
  addBox(-15.0, rY - 0.30, 10.3, 5.4, 0.30, 4.8, slateRoofMat, { isStep: true });
  addBox(-15.0, rY, 10.3, 5.2, 0.08, 4.6, leafSnow, { solid: false, raycast: false });
  addBox(-15.0, rY, 8.0, 5.2, 0.68, 0.20, plankMat);
  addBox(-17.5, rY, 10.3, 0.20, 0.68, 4.4, plankMat);
  const gachalSign = makeSignSprite("🦌 LA GACHAL • REFUGE AD+", "#38bdf8", "rgba(10,20,38,0.94)", 4.2);
  gachalSign.position.set(-15.0, rY + 1.55, 12.9); scene.add(gachalSign);

  // Feu de camp devant La Gachal + 2 bancs en rondins
  const cfY = heightFn(-1.5, 14.6);
  const fireLight = new THREE.PointLight(0xf97316, 30, 24, 1.45);
  fireLight.position.set(-1.5, cfY + 1.4, 14.6); scene.add(fireLight);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.05, 6), emberMat);
  flame.position.set(-1.5, cfY + 0.58, 14.6); scene.add(flame);
  const flameIn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  flameIn.position.set(-1.5, cfY + 0.42, 14.6); scene.add(flameIn);
  const fireRing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.35, 10), darkRockMat);
  fireRing.position.set(-1.5, cfY + 0.14, 14.6); scene.add(fireRing);
  worldMeshes.push(fireRing);
  colliders.push({ minX: -2.4, maxX: -0.6, minY: cfY - 0.5, maxY: cfY + 0.9, minZ: 13.7, maxZ: 15.5, active: true });

  // Rondins-bancs au Nord-Ouest et Sud-Ouest du feu (hors trajets des navNodes)
  const bLog1Y = heightFn(-4.0, 15.2);
  addBox(-4.0, bLog1Y - 0.1, 15.2, 0.52, 0.52, 1.9, trunkMat, { isStep: true });
  const bLog2Y = heightFn(-1.5, 11.9);
  addBox(-1.5, bLog2Y - 0.1, 11.9, 1.9, 0.52, 0.52, trunkMat, { isStep: true });

  let fireT = 0;
  animatedProps.push((dt) => {
    fireT += dt * 9.5;
    flame.scale.set(1 + Math.sin(fireT) * 0.12, 0.95 + Math.cos(fireT * 1.3) * 0.20, 1);
    flameIn.scale.set(1 + Math.cos(fireT * 1.4) * 0.15, 0.9 + Math.sin(fireT * 1.8) * 0.22, 1);
    fireLight.intensity = 28 + Math.sin(fireT * 1.7) * 6;
  });

  // Balises GR alpines
  addTrailPost(-10.8, 5.4, "↗ CROIX DE PRAT");
  addTrailPost(8.2, 11.4, "→ COMBE MAZAMET");
  addTrailPost(10.8, 2.2, "↗ PASSERELLE & NORE");

  // =========================================================
  // 4. SECTEUR CROIX : ✝️ CROIX DE PRAT + BELVÉDÈRE + CAIRNS
  // =========================================================
  const croixBaseY = heightFn(-16.0, -19.5);
  addBox(-16.0, croixBaseY - 1.5, -19.5, 3.2, 1.8, 3.2, stoneWallMat);
  addBox(-16.0, croixBaseY + 0.3, -19.5, 2.2, 0.55, 2.2, stoneWallMat);
  addBox(-16.0, croixBaseY + 0.7, -19.5, 0.55, 8.6, 0.55, galvaSteelMat);
  addBox(-16.0, croixBaseY + 5.9, -19.5, 4.6, 0.50, 0.50, galvaSteelMat);
  const croixRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.18, 10, 26), brightRedMat);
  croixRing.position.set(-16.0, croixBaseY + 6.15, -19.5); scene.add(croixRing);
  const croixGlow = new THREE.PointLight(0xef4444, 26, 22, 1.4);
  croixGlow.position.set(-16.0, croixBaseY + 6.15, -18.0); scene.add(croixGlow);
  const croixSign = makeSignSprite("✝️ CROIX DE PRAT • 940m", "#ef4444", "rgba(32,10,16,0.92)", 3.9);
  croixSign.position.set(-16.0, croixBaseY + 10.2, -19.5); scene.add(croixSign);

  const tabY = heightFn(-10.5, -12.8);
  addBox(-10.5, tabY - 0.5, -12.8, 1.3, 1.55, 1.3, stoneWallMat);
  addBox(-10.5, tabY + 1.05, -12.8, 1.5, 0.14, 1.5, galvaSteelMat, { solid: false, raycast: false });
  [[-21.0, -6.5], [-21.5, -14.5]].forEach(([cx, cz]) => {
    const cy = heightFn(cx, cz);
    [0.45, 0.32, 0.22].forEach((r, idx) => {
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), idx % 2 === 0 ? rockMat : darkRockMat);
      st.position.set(cx, cy + 0.28 + idx * 0.44, cz);
      scene.add(st);
      if (idx === 0) worldMeshes.push(st);
    });
    colliders.push({ minX: cx - 0.52, maxX: cx + 0.52, minY: cy - 0.3, maxY: cy + 1.35, minZ: cz - 0.52, maxZ: cz + 0.52, active: true });
  });

  // =========================================================
  // 5. SECTEUR COMBE : ABRI FORESTIER ONF + PANNEAU D+
  // =========================================================
  const abriY = heightFn(22.5, 18.5);
  addBox(22.5, abriY - 0.5, 18.5, 3.8, 1.15, 1.7, trunkMat);
  [[20.7, 17.75], [24.3, 17.75], [20.7, 19.25], [24.3, 19.25]].forEach(([px, pz]) => {
    addBox(px, abriY + 0.5, pz, 0.22, 1.85, 0.22, darkWoodMat, { solid: false, raycast: false });
  });
  addBox(22.5, abriY + 2.25, 18.5, 4.4, 0.22, 2.5, slateRoofMat, { solid: false, raycast: false });
  addBox(22.5, abriY + 2.46, 18.5, 4.2, 0.08, 2.35, leafSnow, { solid: false, raycast: false });
  addBox(22.5, abriY + 2.08, 17.75, 0.26, 0.24, 0.26, warmBulbMat, { solid: false, raycast: false });

  // Panneau topographique D+ à côté de l'abri
  const boardY = heightFn(16.5, 18.5);
  addBox(15.5, boardY - 0.2, 18.5, 0.16, 2.2, 0.16, trunkMat, { solid: false, raycast: false });
  addBox(17.5, boardY - 0.2, 18.5, 0.16, 2.2, 0.16, trunkMat, { solid: false, raycast: false });
  const topoPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.95, 0.12),
    new THREE.MeshBasicMaterial({ map: makeBillboardTex("MONTAGNE NOIRE", "PIC DE NORE 1211m • D+ AD+", "#38bdf8") })
  );
  topoPanel.position.set(16.5, boardY + 1.55, 18.5);
  scene.add(topoPanel);
  colliders.push({ minX: 15.35, maxX: 17.65, minY: boardY - 0.2, maxY: boardY + 2.1, minZ: 18.25, maxZ: 18.75, active: true });

  // =========================================================
  // 6. SECTEUR NORE : 🌉 PASSERELLE + PILES LISSES + PIC DE NORE
  // =========================================================
  const passY = 5.75;

  // Piles de pierre : corps solide massif dessous + dalle supérieure lisse (isStep) -> zéro blocage en haut des escaliers !
  addBox(5.6, -2.5, -13.0, 4.0, passY + 2.15, 4.2, stoneWallMat);
  addBox(5.6, passY - 0.35, -13.0, 4.2, 0.35, 4.4, stoneWallMat, { isStep: true });

  addBox(22.4, -2.5, -13.0, 4.0, passY + 2.15, 4.2, stoneWallMat);
  addBox(22.4, passY - 0.35, -13.0, 4.2, 0.35, 4.4, stoneWallMat, { isStep: true });

  // Bornes lumineuses aux entrées des piles pour repérer les accès dans la neige
  [[3.8, -10.95], [7.4, -10.95], [20.6, -10.95], [24.2, -10.95]].forEach(([lx, lz]) => {
    addBox(lx, passY, lz, 0.28, 1.05, 0.28, darkMetalMat, { solid: false, raycast: false });
    addBox(lx, passY + 1.08, lz, 0.30, 0.22, 0.30, skyAccentMat, { solid: false, raycast: false });
  });

  buildPasserelleMazamet({ x1: 7.6, x2: 20.4, y: passY, z: -13.0, width: 3.4 });

  // Tour Relais rouge & blanche (1211m) + haubans + radar rotatif
  const towerX = 28.6, towerZ = -21.0;
  const towerY = heightFn(towerX, towerZ);
  for (let s = 0; s < 6; s++) {
    const colMat = s % 2 === 0 ? redPaintMat : whiteMat;
    const rBot = 1.45 - s * 0.18;
    const rTop = 1.45 - (s + 1) * 0.18;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.25, rTop), rBot, 3.8, 8), colMat);
    seg.position.set(towerX, towerY - 0.5 + s * 3.8 + 1.9, towerZ);
    scene.add(seg);
    worldMeshes.push(seg);
  }
  colliders.push({ minX: towerX - 1.35, maxX: towerX + 1.35, minY: towerY - 1, maxY: towerY + 23, minZ: towerZ - 1.35, maxZ: towerZ + 1.35, active: true });

  // Haubans métalliques décoratifs vers le sommet de la tour
  [[31.4, -24.8], [24.5, -24.8], [31.5, -17.2]].forEach(([ax, az]) => {
    const p1 = new THREE.Vector3(ax, heightFn(ax, az), az);
    const p2 = new THREE.Vector3(towerX, towerY + 18.0, towerZ);
    const dVec = p2.clone().sub(p1);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, dVec.length(), 4), cableMat);
    wire.position.copy(p1).add(p2).multiplyScalar(0.5);
    wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dVec.normalize());
    scene.add(wire);
  });

  const radarDish = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.22), galvaSteelMat);
  radarDish.position.set(towerX, towerY + 12.5, towerZ);
  scene.add(radarDish);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff0033 }));
  beacon.position.set(towerX, towerY + 22.8, towerZ); scene.add(beacon);
  let beaconT = 0;
  animatedProps.push((dt) => {
    beaconT += dt * 4.5;
    beacon.visible = Math.sin(beaconT) > -0.2;
    radarDish.rotation.y += dt * 0.9;
  });

  // Plateforme d'observation du Pic de Nore
  const picY = heightFn(26.2, -18.0);
  const deckY = picY + 3.1;
  addBox(26.2, deckY - 0.30, -18.0, 4.6, 0.30, 4.6, darkMetalMat, { isStep: true });
  [[24.1, -20.1], [28.3, -20.1], [24.1, -15.9], [28.3, -15.9]].forEach(([px, pz]) => {
    addBox(px, picY - 1.2, pz, 0.26, deckY - picY + 0.95, 0.26, darkMetalMat, { solid: false, raycast: false });
  });
  addBox(26.2, deckY, -20.2, 4.4, 0.80, 0.18, galvaSteelMat);
  addBox(24.0, deckY, -18.0, 0.18, 0.80, 4.4, galvaSteelMat);
  addBox(28.4, deckY, -18.0, 0.18, 0.80, 4.4, galvaSteelMat);
  // Console météo lumineuse sur le deck
  addBox(25.1, deckY, -19.5, 1.1, 0.95, 0.55, darkMetalMat, { solid: false, raycast: false });
  addBox(25.1, deckY + 0.72, -19.22, 0.85, 0.38, 0.05, skyAccentMat, { solid: false, raycast: false });
  const picSign = makeSignSprite("📡 PIC DE NORE • 1211m", "#ef4444", "rgba(35,8,12,0.92)", 4.0);
  picSign.position.set(26.2, deckY + 3.2, -18.0); scene.add(picSign);

  // Rochers SOLIDES dans l'arène & sapins alpins en périphérie
  [[-27, 17, 1.2], [-27, 7, 1.0], [11, 20, 1.1], [28, 19, 1.3], [-4, -18, 1.4], [-28, -22, 1.3], [29, -3, 1.2]].forEach(([bx, bz, br]) => {
    addBoulder(bx, bz, br, true, true);
  });
  [
    [-38, 18, 1.5], [-40, 2, 1.6], [-39, -16, 1.7], [-34, -29, 1.4], [-24, -35, 1.6],
    [-6, -36, 1.8], [14, -36, 1.5], [36, -32, 1.7], [40, -10, 1.6], [40, 14, 1.5],
    [35, 28, 1.4], [26, 33, 1.6], [4, 34, 1.5], [-18, 34, 1.6], [-36, 28, 1.5],
    [-46, -6, 2.0], [45, -22, 1.9], [-28, -42, 2.1], [22, -40, 1.8]
  ].forEach(([tx, tz, sc]) => addPineTree(tx, tz, sc, true, false));

  // =========================================================
  // 7. GRAPHE DE NAVIGATION BLINDÉ (ESCALIERS & PASSERELLE FLUIDES)
  // =========================================================
  // Secteur Start
  pushNode("n_s_center", -6.0, "terrain", 18.0, "start");
  pushNode("n_s_sw", -22.0, "terrain", 21.0, "start", ["n_s_center"]);
  pushNode("n_s_se", -4.0, "terrain", 21.0, "start", ["n_s_center", "n_s_sw"]);
  pushNode("n_s_w_s", -26.2, "terrain", 19.2, "start", ["n_s_sw"]);
  pushNode("n_s_w", -26.5, "terrain", 13.5, "start", ["n_s_w_s"]);
  pushNode("n_s_nw", -24.5, "terrain", 6.2, "start", ["n_s_w"]);
  pushNode("n_s_wgate", -14.0, "terrain", 6.2, "start", ["n_s_nw"]);
  pushNode("n_s_ne", -7.0, "terrain", 6.4, "start", ["n_s_wgate"]);
  pushNode("n_s_se_mid", -1.5, "terrain", 18.0, "start", ["n_s_center", "n_s_se"]);
  pushNode("n_s_egate", 3.4, "terrain", 14.0, "start", ["n_s_se_mid", "n_s_ne"]);

  // Intérieur & entrées La Gachal
  pushNode("n_gach_in", -14.6, gY, 12.2, "start", [], { onTerrain: false });
  pushNode("n_gach_ds", -15.0, "terrain", 17.8, "start", ["n_gach_in", "n_s_sw", "n_s_center"]);
  pushNode("n_gach_de", -7.5, "terrain", 12.0, "start", ["n_gach_in", "n_s_center", "n_s_ne"]);

  // Balcon & Toit La Gachal (couloir Ouest 100% libre)
  pushNode("n_gach_land", -21.2, bY, 8.9, "start", [], { onTerrain: false });
  pushNode("n_gach_bnw", -18.8, bY, 8.9, "start", ["n_gach_land"], { onTerrain: false });
  pushNode("n_gach_bsw", -18.8, bY, 14.3, "start", ["n_gach_bnw"], { onTerrain: false });
  pushNode("n_gach_bse", -11.0, bY, 14.3, "start", ["n_gach_bsw"], { onTerrain: false });
  pushNode("n_gach_bne", -11.0, bY, 10.3, "start", ["n_gach_bse"], { onTerrain: false });
  pushNode("n_gach_roof", -14.6, rY, 10.3, "start", [], { onTerrain: false });

  // Escalier Ouest La Gachal : large (3,0m), pente douce (7,6m), zéro accroc latéral
  addStairsWithNav("st_gach", "start", -21.8, 17.8, "terrain", bY, 0, -1, 3.0, 7.6, chaletWoodMat, ["n_s_sw", "n_s_w_s"], ["n_gach_land"], plankMat);
  addLadderWithNav("lad_gach", "start", -12.52, 10.3, bY, rY, 1, 0, -13.8, 10.3, ["n_gach_bne", "n_gach_bse"], ["n_gach_roof"]);

  // Secteur Croix de Prat
  pushNode("n_c_gate", -14.0, "terrain", 1.5, "croix");
  pushNode("n_c_sw", -24.5, "terrain", -2.0, "croix", ["n_c_gate"]);
  pushNode("n_c_bar", -29.0, "terrain", -10.0, "croix", ["n_c_sw"]);
  pushNode("n_c_mid", -15.5, "terrain", -7.5, "croix", ["n_c_gate", "n_c_sw"]);
  pushNode("n_c_top", -16.0, "terrain", -15.2, "croix", ["n_c_mid", "n_c_bar"]);
  pushNode("n_c_nw", -26.0, "terrain", -19.5, "croix", ["n_c_bar", "n_c_top"]);
  pushNode("n_c_ne", -10.0, "terrain", -19.5, "croix", ["n_c_top"]);

  // Secteur Combe de Mazamet
  pushNode("n_p_gate", 8.8, "terrain", 14.0, "combe");
  pushNode("n_p_mid", 18.0, "terrain", 14.0, "combe", ["n_p_gate"]);
  pushNode("n_p_bar1", 29.0, "terrain", 14.0, "combe", ["n_p_mid"]);
  pushNode("n_p_bar2", 18.0, "terrain", 21.0, "combe", ["n_p_mid", "n_p_bar1"]);
  pushNode("n_p_ngate", 14.0, "terrain", 6.2, "combe", ["n_p_mid"]);
  pushNode("n_p_ridge", 25.5, "terrain", 10.0, "combe", ["n_p_mid", "n_p_bar1", "n_p_ngate"]);

  // Secteur Gorge, Passerelle & Pic de Nore
  pushNode("n_n_gate", 14.0, "terrain", 1.5, "nore");
  pushNode("n_n_gorge_s", 14.0, "terrain", -5.5, "nore", ["n_n_gate"]);
  pushNode("n_n_gorge_m", 14.0, "terrain", -14.0, "nore", ["n_n_gorge_s"]);
  pushNode("n_n_bar", 14.0, "terrain", -23.0, "nore", ["n_n_gorge_m"]);

  pushNode("n_n_haut_s", 5.6, "terrain", -2.6, "nore", ["n_n_gate"]);
  pushNode("n_n_haut", 5.6, passY, -13.0, "nore", [], { onTerrain: false });
  pushNode("n_n_haut_n", 5.6, "terrain", -19.5, "nore", ["n_n_gorge_m", "n_n_bar"]);
  pushNode("n_n_pass_mid", 14.0, passY, -13.0, "nore", ["n_n_haut"], { onTerrain: false });
  pushNode("n_n_pic_w", 22.4, passY, -13.0, "nore", ["n_n_pass_mid"], { onTerrain: false });
  pushNode("n_n_pic_s", 22.4, "terrain", -2.6, "nore", ["n_n_gate"]);

  // Escaliers Passerelle : larges (3,4m), alignés sur les piles + descente Nord Hautpoul + rampe Est Pic de Nore
  addStairsWithNav("st_pass_w", "nore", 5.6, -4.0, "terrain", passY, 0, -1, 3.4, 6.9, stoneWallMat, ["n_n_haut_s"], ["n_n_haut"], galvaSteelMat);
  addStairsWithNav("st_pass_e", "nore", 22.4, -4.0, "terrain", passY, 0, -1, 3.4, 6.9, stoneWallMat, ["n_n_pic_s"], ["n_n_pic_w"], galvaSteelMat);
  addStairsWithNav("st_haut_n", "nore", 5.6, -18.6, "terrain", passY, 0, 1, 2.8, 3.5, stoneWallMat, ["n_n_haut_n"], ["n_n_haut"], galvaSteelMat);

  const picEastY = Math.max(passY + 0.25, heightFn(26.6, -13.0));
  pushNode("n_n_ne_trail", 22.2, "terrain", -21.2, "nore", ["n_n_bar"]);
  pushNode("n_n_pic_top", 27.4, "terrain", -13.0, "nore", ["n_n_ne_trail"]);
  addStairsWithNav("st_pic_e", "nore", 24.4, -13.0, passY, picEastY, 1, 0, 3.4, 2.2, stoneWallMat, ["n_n_pic_w"], ["n_n_pic_top"]);

  pushNode("n_n_deck", 26.2, deckY, -17.6, "nore", [], { onTerrain: false });
  addLadderWithNav("lad_n_tower", "nore", 26.2, -15.62, "terrain", deckY, 0, 1, 26.2, -17.6, ["n_n_pic_top"], ["n_n_deck"]);

  linkNodes("n_s_wgate", "n_c_gate", { doorReq: "door_w" });
  linkNodes("n_s_egate", "n_p_gate", { doorReq: "door_e" });
  linkNodes("n_p_ngate", "n_n_gate", { doorReq: "door_n" });

  // Éclairage alpin (4 lampes équilibrées, zéro surcharge GPU)
  addLamp(-6.0, 5.4, 18.0, 0xffe4b5, 34, 42);
  addLamp(-15.5, 5.5, -14.0, 0xfef08a, 34, 42);
  addLamp(20.0, 5.4, 13.0, 0xbae6fd, 32, 40);
  addLamp(14.0, 9.4, -13.0, 0x7dd3fc, 40, 46, false);

  // =========================================================
  // 8. 4 EMPLACEMENTS DE BOÎTE MYSTÈRE & 7 STATIONS FIXES
  // =========================================================
  addBoxSpot({ id: "nore_box_0", name: "Balcon La Gachal",  zone: "start", x: -15.2, y: bY,        z: 16.0,  rotY: Math.PI });
  addBoxSpot({ id: "nore_box_1", name: "Croix de Prat",     zone: "croix", x: -22.5, y: "terrain", z: -19.5, rotY: 0 });
  addBoxSpot({ id: "nore_box_2", name: "Combe de Mazamet",  zone: "combe", x: 21.5,  y: "terrain", z: 6.8,   rotY: 0 });
  addBoxSpot({ id: "nore_box_3", name: "Flanc Pic de Nore", zone: "nore",  x: 26.8,  y: "terrain", z: -6.5,  rotY: -Math.PI / 2 });

  addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -12.2, y: gY,        z: 9.0,   color: "#38bdf8", icon: "💙" });
  addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: 4.5,   y: "terrain", z: 8.5,   color: "#f59e0b", icon: "📦" });
  addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -10.5, y: "terrain", z: -21.5, color: "#22c55e", icon: "⚡" });
  addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -27.5, y: "terrain", z: -2.5,  color: "#10b981", icon: "🔄" });
  addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 26.8,  y: "terrain", z: 9.5,   color: "#f97316", icon: "🔥" });
  addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 2.4,   y: "terrain", z: -17.2, color: "#ef4444", icon: "❤️" });
  addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 29.0,  y: "terrain", z: -11.5, color: "#c084fc", icon: "✨" });

  return { minX: -31.2, maxX: 31.2, minZ: -25.2, maxZ: 23.2 };
}
