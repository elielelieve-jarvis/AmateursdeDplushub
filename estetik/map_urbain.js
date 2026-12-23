import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import {
  makeCyberPanelTex,
  makeHelipadTex,
  makeBillboardTex,
  makeSignSprite
} from "./map_builder.js";

export function buildUrbainMap(B) {
  const {
    scene, heightFn, mats, colliders, worldMeshes, animatedProps,
    addBoxSpot, pushNode, linkNodes, addBox, addSlopedFenceZ, addSlopedFenceX,
    addStairsWithNav, addLadderWithNav, addNaturalDoor, addBarricade,
    addStation, addLamp, addBus
  } = B;

  const {
    darkMetalMat, lightMetalMat, galvaSteelMat, windowCyanMat,
    neonPinkMat, neonCyanMat, neonPurpleMat, neonYellowMat, brightRedMat
  } = mats;

  const concreteMat = new THREE.MeshLambertMaterial({ map: makeCyberPanelTex("#475569", "#243040", "#38bdf8", 4, 2) });
  const stationWallMat = new THREE.MeshLambertMaterial({ map: makeCyberPanelTex("#5b6b80", "#2d3a4b", "#00d4ff", 4, 2) });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const heliMat = new THREE.MeshLambertMaterial({ map: makeHelipadTex() });

  // Bassin lumineux + onde animée dans la Plaza du Métro
  const puddleMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.28 });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(5.4, 24), puddleMat);
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(0, -1.06, 18.2);
  scene.add(puddle);
  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.25, 24),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  ripple.rotation.x = -Math.PI / 2; ripple.position.set(0, -1.04, 18.2);
  scene.add(ripple);
  let ripT = 0;
  animatedProps.push((dt) => {
    ripT = (ripT + dt * 0.55) % 1;
    ripple.scale.setScalar(0.6 + ripT * 3.8);
    ripple.material.opacity = 0.48 * (1 - ripT);
  });

  // Bornes néon solides autour de la Plaza
  [[-6.2, 18.2], [6.2, 18.2], [-4.5, 22.0], [4.5, 22.0]].forEach(([bx, bz]) => {
    const by = heightFn(bx, bz);
    addBox(bx, by - 0.2, bz, 0.34, 0.95, 0.34, darkMetalMat);
    addBox(bx, by + 0.72, bz, 0.36, 0.16, 0.36, neonCyanMat, { solid: false, raycast: false });
  });

  // Périmètre urbain hermétique (X: -26..26, Z: -32..26)
  addSlopedFenceZ(26, -26, -17.5, darkMetalMat, lightMetalMat);
  addSlopedFenceZ(26, -14.5, 14.5, darkMetalMat, lightMetalMat);
  addSlopedFenceZ(26, 17.5, 26, darkMetalMat, lightMetalMat);
  addBox(0, -2, -32, 52, 14.0, 0.9, stationWallMat, { colH: 45 });
  addSlopedFenceX(-26, 8, 26, darkMetalMat, lightMetalMat);
  addBox(-26, -2, 3.75, 0.8, 12.5, 8.5, stationWallMat, { colH: 45 });
  addBox(-26, -2, -7.75, 0.8, 12.5, 8.5, stationWallMat, { colH: 45 });
  addBox(-26, 5.05, -2.0, 0.8, 5.6, 3.4, stationWallMat, { colH: 38 });
  addBox(26, 5.05, -2.0, 0.8, 5.6, 3.4, stationWallMat, { colH: 38 });
  addSlopedFenceX(-26, -20.5, -12, darkMetalMat, lightMetalMat);
  addSlopedFenceX(-26, -32, -23.5, darkMetalMat, lightMetalMat);
  addSlopedFenceX(26, 8, 26, darkMetalMat, lightMetalMat);
  addBox(26, -2, 3.75, 0.8, 12.5, 8.5, stationWallMat, { colH: 45 });
  addBox(26, -2, -7.75, 0.8, 12.5, 8.5, stationWallMat, { colH: 45 });
  addSlopedFenceX(26, -20.5, -12, darkMetalMat, lightMetalMat);
  addSlopedFenceX(26, -32, -23.5, darkMetalMat, lightMetalMat);

  // Séparations internes blindées
  addBox(-14.7, -2, 8, 22.6, 12.5, 0.9, stationWallMat, { colH: 45 });
  addBox(14.7, -2, 8, 22.6, 12.5, 0.9, stationWallMat, { colH: 45 });
  addBox(0, 4.6, 8, 6.8, 5.9, 0.9, stationWallMat, { solid: false });
  const gareSign = makeSignSprite("🚉 NÉO-GARE CENTRALE • HALL", "#00d4ff", "rgba(8,14,32,0.95)", 4.8);
  gareSign.position.set(0, 7.6, 8.9); scene.add(gareSign);

  addBox(-21.1, -1, -12, 9.8, 12.0, 0.9, stationWallMat, { colH: 45 });
  addBox(0.0, -1, -12, 19.6, 12.0, 0.9, stationWallMat, { colH: 45 });
  addBox(21.1, -1, -12, 9.8, 12.0, 0.9, stationWallMat, { colH: 45 });
  addBox(-13.0, 5.4, -12, 6.4, 5.6, 0.9, stationWallMat, { solid: false });
  addBox(13.0, 5.4, -12, 6.4, 5.6, 0.9, stationWallMat, { solid: false });
  addSlopedFenceX(0, -32, -12, darkMetalMat, neonPurpleMat, 3.8);

  // 3 Obstacles urbains
  addNaturalDoor({ id: "door_n", name: "Grille Néo-Gare",         cost: 750,  x: 0.0,   z: 8.0,   w: 6.8, d: 1.2, zone: "hall",    style: "gate" });
  addNaturalDoor({ id: "door_w", name: "Barrage — Colline Héli",  cost: 1000, x: -13.0, z: -12.0, w: 6.4, d: 1.2, zone: "rooftop", style: "police" });
  addNaturalDoor({ id: "door_e", name: "Rideau — Centrale Tesla", cost: 1500, x: 13.0,  z: -12.0, w: 6.4, d: 1.2, zone: "reactor", style: "shutter" });

  // 6 Barricades
  const mezY = 5.4;
  addBarricade("bar_1", -16, 26,  "z", -1, "start",   "u_s_sw",   concreteMat);
  addBarricade("bar_2", 16,  26,  "z", -1, "start",   "u_s_se",   concreteMat);
  addBarricade("bar_3", -26, -2,  "x", 1,  "hall",    "u_h_wbar", stationWallMat, { ceilingY: mezY - 0.35 });
  addBarricade("bar_4", 26,  -2,  "x", -1, "hall",    "u_h_ebar", stationWallMat, { ceilingY: mezY - 0.35 });
  addBarricade("bar_5", -26, -22, "x", 1,  "rooftop", "u_r_bar",  concreteMat);
  addBarricade("bar_6", 26,  -22, "x", -1, "reactor", "u_e_bar",  concreteMat);

  // --- SECTEUR START : BASSIN MÉTRO + BUS + PASSERELLE NÉON (ovY = 4.2) ---
  addBus(-9.5, 19.8, 0xeab308);
  const ovY = 4.2;
  addBox(0.0, ovY - 0.30, 13.0, 47.4, 0.30, 3.8, roofMat);
  [-19.2, 19.2].forEach((px) => {
    [11.4, 14.6].forEach((pz) => addBox(px, -2.0, pz, 0.55, ovY + 1.7, 0.55, darkMetalMat));
  });
  addBox(0.0, ovY, 11.2, 47.0, 0.90, 0.18, neonPinkMat);
  addBox(-11.8, ovY, 14.8, 14.8, 0.90, 0.18, neonCyanMat);
  addBox(11.8, ovY, 14.8, 14.8, 0.90, 0.18, neonCyanMat);

  const bb1 = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 2.0),
    new THREE.MeshBasicMaterial({ map: makeBillboardTex("NÉO-TRANSIT", "LIGNE D+ • EXPRESS 24/7", "#00d4ff"), side: THREE.DoubleSide })
  );
  bb1.position.set(-11.5, ovY + 1.8, 15.0); scene.add(bb1);
  const bb2 = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 2.0),
    new THREE.MeshBasicMaterial({ map: makeBillboardTex("AD+ CYBER", "SURVIE ZONE ROUGE", "#ff006e"), side: THREE.DoubleSide })
  );
  bb2.position.set(11.5, ovY + 1.8, 15.0); scene.add(bb2);

  // --- SECTEUR HALL : DOUBLE MEZZANINE (5.4m) + POSTE CONTRÔLE (8.2m) ---
  const ctrlY = 8.2;
  for (let ax = -18; ax <= 18; ax += 9) {
    addBox(ax, 10.4, -2.0, 0.55, 0.45, 20.0, darkMetalMat, { solid: false, raycast: false });
    addBox(ax, 10.22, -2.0, 0.18, 0.14, 16.0, neonCyanMat, { solid: false, raycast: false });
  }
  const depSign = makeSignSprite("🚆 PROCHAIN TRAIN : ENFER — VOIE 666", "#facc15", "rgba(18,12,8,0.94)", 6.4);
  depSign.position.set(0, 8.9, -11.0); scene.add(depSign);

  addBox(-21.2, mezY - 0.30, -2.0, 8.8, 0.30, 18.8, roofMat);
  addBox(21.2, mezY - 0.30, -2.0, 8.8, 0.30, 18.8, roofMat);
  addBox(0.0, mezY - 0.30, -2.2, 33.6, 0.30, 4.2, roofMat);
  addBox(0.0, mezY - 0.38, -4.2, 33.4, 0.10, 0.12, neonPinkMat, { solid: false, raycast: false });
  addBox(0.0, mezY - 0.38, -0.2, 33.4, 0.10, 0.12, neonCyanMat, { solid: false, raycast: false });

  addBox(-16.9, mezY, 1.8, 0.20, 0.90, 3.8, neonCyanMat);
  addBox(16.9, mezY, 1.8, 0.20, 0.90, 3.8, neonCyanMat);
  addBox(-16.9, mezY, -7.85, 0.20, 0.90, 7.1, neonCyanMat);
  addBox(16.9, mezY, -7.85, 0.20, 0.90, 7.1, neonCyanMat);

  addBox(21.2, ctrlY - 0.30, -8.2, 5.2, 0.30, 5.2, darkMetalMat);
  addBox(18.7, ctrlY, -8.2, 0.18, 0.82, 5.0, neonPinkMat);
  addBox(23.2, ctrlY, -8.2, 0.7, 1.0, 3.2, darkMetalMat);
  addBox(22.82, ctrlY + 0.72, -8.2, 0.08, 0.45, 2.8, windowCyanMat, { solid: false, raycast: false });

  // --- SECTEUR ROOFTOP (NW) : HÉLIPORT (~5.0m) + TOUR VENTILATION (8.0m) ---
  const heliY = 5.02;
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 11.0), heliMat);
  pad.rotation.x = -Math.PI / 2; pad.position.set(-13.0, heliY, -25.2); scene.add(pad);
  const heliLights = [];
  [[-18.6, -30.6], [-7.4, -30.6], [-18.6, -19.8], [-7.4, -19.8]].forEach(([hx, hz]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    m.position.set(hx, heliY + 0.26, hz); scene.add(m); heliLights.push(m);
  });
  let hT = 0;
  animatedProps.push((dt) => {
    hT += dt * 5;
    const on = Math.sin(hT) > 0;
    heliLights.forEach((m) => { m.visible = on; });
  });

  const ventY = heliY + 3.0;
  addBox(-22.2, heliY - 1.5, -28.0, 4.6, 4.5, 4.6, darkMetalMat);
  const fanGroup = new THREE.Group();
  fanGroup.position.set(-22.2, ventY + 0.08, -28.0);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.42), galvaSteelMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 3.2), galvaSteelMat);
  fanGroup.add(blade1, blade2);
  scene.add(fanGroup);
  animatedProps.push((dt) => { fanGroup.rotation.y += dt * 2.6; });

  const heliSign = makeSignSprite("🚁 HÉLIPORT COLLINE D+", "#facc15", "rgba(28,22,8,0.94)", 3.9);
  heliSign.position.set(-13.0, heliY + 3.2, -25.2); scene.add(heliSign);

  // --- SECTEUR REACTOR (NE) : CENTRALE TESLA (6.8m) + BOBINES SOLIDES ---
  const teslaY = 6.8;
  addBox(13.0, teslaY - 0.30, -25.4, 23.2, 0.30, 11.6, roofMat);
  [[2.0, -30.6], [24.0, -30.6], [2.0, -20.0], [24.0, -20.0]].forEach(([px, pz]) => {
    addBox(px, 0, pz, 0.65, teslaY - 0.3, 0.65, darkMetalMat);
  });
  addBox(3.1, teslaY, -19.7, 3.2, 0.85, 0.18, neonPurpleMat);
  addBox(13.9, teslaY, -19.7, 12.2, 0.85, 0.18, neonPurpleMat);
  addBox(23.7, teslaY, -19.7, 1.6, 0.85, 0.18, neonPurpleMat);

  const coilRings = [];
  [4.5, 21.5].forEach((tx) => {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.68, 5.2, 8), darkMetalMat);
    coil.position.set(tx, teslaY + 2.6, -29.2);
    scene.add(coil);
    worldMeshes.push(coil);
    colliders.push({
      minX: tx - 0.72, maxX: tx + 0.72,
      minY: teslaY, maxY: teslaY + 5.2,
      minZ: -29.2 - 0.72, maxZ: -29.2 + 0.72,
      active: true
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.14, 6, 16), neonPurpleMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(tx, teslaY + 5.0, -29.2); scene.add(ring);
    coilRings.push(ring);
  });
  const arcMesh = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
  arcMesh.position.set(13.0, teslaY + 5.0, -29.2);
  scene.add(arcMesh);
  let arcT = 0;
  animatedProps.push((dt) => {
    arcT += dt * 16;
    coilRings.forEach((r) => { r.rotation.z += dt * 2.4; });
    arcMesh.visible = Math.sin(arcT) > -0.35;
    arcMesh.position.y = teslaY + 5.0 + Math.sin(arcT * 2.3) * 0.28;
    arcMesh.scale.y = 0.7 + Math.abs(Math.cos(arcT * 1.7)) * 1.2;
  });

  const elecSign = makeSignSprite("⚡ CENTRALE TESLA • PaP", "#c084fc", "rgba(28,10,42,0.94)", 4.3);
  elecSign.position.set(13.0, teslaY + 2.8, -25.2); scene.add(elecSign);

  // Skyline cyberpunk
  const skylineMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  [
    [-46, -40, 14, 38, 12], [-22, -52, 16, 46, 12], [12, -52, 18, 52, 12], [46, -38, 14, 40, 14],
    [48, -2, 14, 36, 14], [46, 32, 14, 42, 12], [18, 50, 16, 34, 12],
    [-14, 50, 16, 44, 12], [-46, 30, 14, 36, 12], [-48, -4, 14, 42, 14]
  ].forEach(([bx, bz, bw, bh, bd], idx) => {
    const gy = heightFn(bx, bz);
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), skylineMat);
    m.position.set(bx, gy - 2 + bh / 2, bz); scene.add(m);
    const winMat = idx % 3 === 0 ? windowCyanMat : (idx % 3 === 1 ? neonYellowMat : neonPinkMat);
    for (let wy = 4; wy < bh - 3; wy += 4.6) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, 0.85, bd + 0.16), winMat);
      strip.position.set(bx, gy - 2 + wy, bz); scene.add(strip);
    }
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 8, 6), darkMetalMat);
    spire.position.set(bx, gy - 2 + bh + 4, bz); scene.add(spire);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), brightRedMat);
    tip.position.set(bx, gy - 2 + bh + 8, bz); scene.add(tip);
  });

  // --- GRAPHE DE NAVIGATION (NÉO-GARE) ---
  pushNode("u_s_center", 0.0, "terrain", 22.8, "start");
  pushNode("u_s_plaza", 0.0, "terrain", 17.5, "start", ["u_s_center"]);
  pushNode("u_s_sw", -16.0, "terrain", 23.2, "start");
  pushNode("u_s_bus_s", -9.5, "terrain", 24.5, "start", ["u_s_sw", "u_s_center"]);
  pushNode("u_s_bus_nw", -14.5, "terrain", 16.2, "start", ["u_s_sw"]);
  pushNode("u_s_bus_n", -9.5, "terrain", 14.8, "start", ["u_s_bus_nw", "u_s_plaza"]);
  pushNode("u_s_se", 16.0, "terrain", 23.2, "start", ["u_s_center", "u_s_plaza"]);
  pushNode("u_s_wside", -21.5, "terrain", 23.2, "start", ["u_s_sw"]);
  pushNode("u_s_eside", 21.5, "terrain", 23.2, "start", ["u_s_se"]);
  pushNode("u_s_ngate", 0.0, "terrain", 10.6, "start", ["u_s_plaza", "u_s_bus_n"]);

  pushNode("u_s_ovw", -19.0, ovY, 13.0, "start", [], { onTerrain: false });
  pushNode("u_s_ovc", 0.0, ovY, 13.0, "start", ["u_s_ovw"], { onTerrain: false });
  pushNode("u_s_ove", 19.0, ovY, 13.0, "start", ["u_s_ovc"], { onTerrain: false });
  addStairsWithNav("st_u_ovw", "start", -21.5, 22.1, "terrain", ovY, 0, -1, 2.8, 7.2, concreteMat, ["u_s_wside"], ["u_s_ovw"], neonCyanMat);
  addStairsWithNav("st_u_ove", "start", 21.5, 22.1, "terrain", ovY, 0, -1, 2.8, 7.2, concreteMat, ["u_s_eside"], ["u_s_ove"], neonCyanMat);

  pushNode("u_h_gate", 0.0, "terrain", 5.2, "hall");
  pushNode("u_h_mid", 0.0, "terrain", -2.0, "hall", ["u_h_gate"]);
  pushNode("u_h_wbar", -23.0, "terrain", -2.0, "hall", ["u_h_mid"]);
  pushNode("u_h_ebar", 23.0, "terrain", -2.0, "hall", ["u_h_mid"]);
  pushNode("u_h_wgate", -13.0, "terrain", -9.4, "hall", ["u_h_mid", "u_h_wbar"]);
  pushNode("u_h_egate", 13.0, "terrain", -9.4, "hall", ["u_h_mid", "u_h_ebar"]);

  pushNode("u_h_mws", -20.8, mezY, 5.4, "hall", [], { onTerrain: false });
  pushNode("u_h_mw", -20.8, mezY, -2.2, "hall", ["u_h_mws"], { onTerrain: false });
  pushNode("u_h_sky", 0.0, mezY, -2.2, "hall", ["u_h_mw"], { onTerrain: false });
  pushNode("u_h_me", 20.8, mezY, -2.2, "hall", ["u_h_sky"], { onTerrain: false });
  pushNode("u_h_mes", 20.8, mezY, 5.4, "hall", ["u_h_me"], { onTerrain: false });
  pushNode("u_h_ctrl", 21.2, ctrlY, -8.2, "hall", [], { onTerrain: false });

  addStairsWithNav("st_u_mw", "hall", -10.0, 5.4, "terrain", mezY, -1, 0, 2.8, 6.8, concreteMat, ["u_h_gate", "u_h_mid"], ["u_h_mws"], neonCyanMat);
  addStairsWithNav("st_u_me", "hall", 10.0, 5.4, "terrain", mezY, 1, 0, 2.8, 6.8, concreteMat, ["u_h_gate", "u_h_mid"], ["u_h_mes"], neonCyanMat);
  addLadderWithNav("lad_u_ctrl", "hall", 21.2, -5.52, mezY, ctrlY, 0, 1, 21.2, -7.2, ["u_h_me"], ["u_h_ctrl"]);

  pushNode("u_r_gate", -13.0, "terrain", -14.5, "rooftop");
  pushNode("u_r_bar", -23.0, "terrain", -22.0, "rooftop", ["u_r_gate"]);
  pushNode("u_r_heli", -13.0, "terrain", -24.5, "rooftop", ["u_r_gate", "u_r_bar"]);
  pushNode("u_r_vent", -22.2, ventY, -28.0, "rooftop", [], { onTerrain: false });
  addLadderWithNav("lad_u_vent", "rooftop", -22.2, -25.62, "terrain", ventY, 0, 1, -22.2, -27.5, ["u_r_heli", "u_r_bar"], ["u_r_vent"]);

  pushNode("u_e_gate", 13.0, "terrain", -14.5, "reactor");
  pushNode("u_e_sw", 6.2, "terrain", -13.4, "reactor", ["u_e_gate"]);
  pushNode("u_e_mid", 13.0, "terrain", -17.5, "reactor", ["u_e_gate"]);
  pushNode("u_e_under", 13.0, "terrain", -24.0, "reactor", ["u_e_mid"]);
  pushNode("u_e_bar", 23.0, "terrain", -22.0, "reactor", ["u_e_mid", "u_e_under"]);

  pushNode("u_e_deck_w", 6.2, teslaY, -24.5, "reactor", [], { onTerrain: false });
  pushNode("u_e_deck", 13.0, teslaY, -24.5, "reactor", ["u_e_deck_w"], { onTerrain: false });
  pushNode("u_e_deck_e", 21.5, teslaY, -24.5, "reactor", ["u_e_deck"], { onTerrain: false });

  addStairsWithNav("st_u_elec", "reactor", 6.2, -14.1, "terrain", teslaY, 0, -1, 2.8, 5.5, concreteMat, ["u_e_sw"], ["u_e_deck_w"], neonPurpleMat);
  addLadderWithNav("lad_u_elec", "reactor", 21.5, -19.52, "terrain", teslaY, 0, 1, 21.5, -21.2, ["u_e_bar", "u_e_mid"], ["u_e_deck_e"]);

  linkNodes("u_s_ngate", "u_h_gate", { doorReq: "door_n" });
  linkNodes("u_h_wgate", "u_r_gate", { doorReq: "door_w" });
  linkNodes("u_h_egate", "u_e_gate", { doorReq: "door_e" });

  addLamp(0, 7.5, 18, 0x7dd3fc, 38, 46, false);
  addLamp(0, 7.8, -2, 0xffe4b5, 42, 48, false);
  addLamp(-13, 5.5, -24, 0xfef08a, 36, 42, false);
  addLamp(13, 6.8, -24, 0xc084fc, 40, 44, false);

  // 4 Emplacements de Boîte Mystère (Index 0 = zone de spawn, forcé en Difficile / Impossible)
  addBoxSpot({ id: "urb_box_0", name: "Passerelle Métro (Spawn)", zone: "start",   x: 13.5, y: ovY,       z: 11.9,  rotY: 0 });
  addBoxSpot({ id: "urb_box_1", name: "Skybridge Grand Hall",     zone: "hall",    x: 0.0,  y: mezY,      z: -3.5,  rotY: 0 });
  addBoxSpot({ id: "urb_box_2", name: "Colline de l'Héliport",    zone: "rooftop", x: -4.2, y: "terrain", z: -26.5, rotY: -Math.PI / 2 });
  addBoxSpot({ id: "urb_box_3", name: "Parvis Centrale Tesla",    zone: "reactor", x: 18.5, y: "terrain", z: -15.0, rotY: 0 });

  // 7 Stations fixes (Atouts, Munitions & Pack-a-Punch)
  addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -13.5, y: ovY,       z: 11.9,  color: "#38bdf8", icon: "💙" });
  addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 24.6,  y: "terrain", z: 18.8,  color: "#f97316", icon: "🔥" });
  addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -24.6, y: "terrain", z: 4.5,   color: "#10b981", icon: "🔄" });
  addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: 24.6,  y: mezY,      z: 3.2,   color: "#f59e0b", icon: "📦" });
  addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -1.8,  y: "terrain", z: -15.5, color: "#22c55e", icon: "⚡" });
  addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: -13.0, y: "terrain", z: -30.5, color: "#ef4444", icon: "❤️" });
  addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 13.0,  y: teslaY,    z: -30.2, color: "#c084fc", icon: "✨" });

  return { minX: -25.2, maxX: 25.2, minZ: -31.2, maxZ: 25.2 };
}
