import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

function buildMaxAmmoModel() {
  const g = new THREE.Group();
  const oliveMat = new THREE.MeshLambertMaterial({ color: 0x3f6212, emissive: 0x1a2e05, emissiveIntensity: 0.35 });
  const darkMetal = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const brassMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  // Caisse métallique militaire
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.44), oliveMat);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.08, 0.48), darkMetal);
  lid.position.y = 0.24;

  // Poignée supérieure + fermoirs dorés
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 12, Math.PI), brassMat);
  handle.position.set(0, 0.28, 0);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.09, 0.46), brassMat);
  band.position.y = 0.02;

  [-0.22, 0.22].forEach((cx) => {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.49), brassMat);
    clasp.position.set(cx, 0.14, 0);
    g.add(clasp);
  });

  // Cartouches en laiton qui dépassent sur le devant
  for (let i = -2; i <= 2; i++) {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 6), brassMat);
    shell.position.set(i * 0.11, 0.06, 0.25);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.07, 6), tipMat);
    tip.position.set(i * 0.11, 0.175, 0.25);
    g.add(shell, tip);
  }

  g.add(box, lid, handle, band);
  return g;
}

function buildDoublePointsModel() {
  const g = new THREE.Group();
  const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const backMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });

  const addBar = (w, h, d, x, y, z, rz = 0, mat = cyanMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.z = rz;
    g.add(m);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, d * 0.55), backMat);
    frame.position.set(x, y, z);
    frame.rotation.z = rz;
    g.add(frame);
  };

  // Symbole "×" à gauche
  addBar(0.46, 0.11, 0.13, -0.30, -0.02, 0, Math.PI / 4, goldMat);
  addBar(0.46, 0.11, 0.13, -0.30, -0.02, 0, -Math.PI / 4, goldMat);

  // Chiffre "2" stylisé à droite
  addBar(0.40, 0.11, 0.14, 0.26, 0.26, 0, 0, cyanMat);   // haut
  addBar(0.11, 0.26, 0.14, 0.41, 0.14, 0, 0, cyanMat);   // droite haut
  addBar(0.40, 0.11, 0.14, 0.26, 0.01, 0, 0, cyanMat);   // milieu
  addBar(0.11, 0.26, 0.14, 0.11, -0.12, 0, 0, cyanMat);  // gauche bas
  addBar(0.42, 0.11, 0.14, 0.26, -0.25, 0, 0, cyanMat);  // bas

  // Anneau énergétique autour du ×2
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.035, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72 })
  );
  g.add(ring);
  return g;
}

function buildNukeModel() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const radMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const finMat = new THREE.MeshLambertMaterial({ color: 0x334155 });

  // Corps ogival incliné façon bombe Fat Man
  const bomb = new THREE.Group();
  bomb.rotation.z = -0.58;

  const hull = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 10), bodyMat);
  hull.scale.set(0.88, 1.48, 0.88);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), radMat);
  nose.position.y = 0.40;

  const stripe1 = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.032, 6, 16), hazardMat);
  stripe1.rotation.x = Math.PI / 2;
  stripe1.position.y = 0.14;

  const stripe2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 6, 16), radMat);
  stripe2.rotation.x = Math.PI / 2;
  stripe2.position.y = -0.16;

  // Empannage arrière + 4 ailerons
  const tailRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.18, 10, 1, true), finMat);
  tailRing.position.y = -0.44;
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.22), finMat);
    fin.position.set(Math.sin(ang) * 0.16, -0.42, Math.cos(ang) * 0.16);
    fin.rotation.y = ang;
    bomb.add(fin);
  }

  bomb.add(hull, nose, stripe1, stripe2, tailRing);
  g.add(bomb);
  return g;
}

function buildInstaKillModel() {
  const g = new THREE.Group();
  const boneMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9, emissive: 0x450a0a, emissiveIntensity: 0.25 });
  const socketMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xff1133 });

  // Crâne supérieur
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), boneMat);
  cranium.scale.set(0.95, 1.05, 1.05);
  cranium.position.y = 0.12;

  // Pommettes + mâchoire
  const cheeks = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.36), boneMat);
  cheeks.position.set(0, -0.06, 0.08);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.30), boneMat);
  jaw.position.set(0, -0.24, 0.10);

  // Orbites noires + pupilles rouges incandescentes
  [-0.12, 0.12].forEach((ex) => {
    const sock = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), socketMat);
    sock.scale.set(1.0, 0.9, 0.55);
    sock.position.set(ex, 0.08, 0.27);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), redGlowMat);
    pupil.position.set(ex, 0.08, 0.32);
    g.add(sock, pupil);
  });

  // Cavité nasale + dents
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.10, 4), socketMat);
  nose.position.set(0, -0.05, 0.30);

  for (let i = -2; i <= 2; i++) {
    const gap = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 0.04), socketMat);
    gap.position.set(i * 0.062, -0.22, 0.25);
    g.add(gap);
  }

  // Halo cramoisi derrière le crâne
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.50, 0.028, 6, 18),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.65 })
  );
  aura.position.y = 0.02;

  g.add(cranium, cheeks, jaw, nose, aura);
  return g;
}

export function createPowerupDropMesh(type, meta) {
  const root = new THREE.Group();
  const hex = meta?.hex || 0xfacc15;

  let model;
  if (type === "maxammo") model = buildMaxAmmoModel();
  else if (type === "double") model = buildDoublePointsModel();
  else if (type === "nuke") model = buildNukeModel();
  else if (type === "insta") model = buildInstaKillModel();
  else model = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: hex }));

  // Anneau lumineux plat + aura douce pour repérer facilement le bonus de loin
  const haloMat = new THREE.MeshBasicMaterial({
    color: hex, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const haloRing = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.68, 20), haloMat);
  haloRing.rotation.x = -Math.PI / 2;
  haloRing.position.y = -0.62;

  const glowBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 10, 8),
    new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending })
  );

  root.add(model, haloRing, glowBall);
  root.userData = {
    model,
    haloRing,
    glowBall,
    phase: Math.random() * Math.PI * 2
  };
  return root;
}

export function animatePowerupDropMesh(root, dt, nowDate) {
  const u = root.userData;
  if (!u || !u.model) return;

  u.phase = (u.phase || 0) + dt * 2.4;
  u.model.rotation.y += dt * 2.1;

  // Lévitation douce autour de baseY
  const bob = Math.sin(u.phase) * 0.14;
  u.model.position.y = bob;
  if (u.glowBall) {
    u.glowBall.position.y = bob;
    const pulse = 0.92 + Math.sin(u.phase * 1.8) * 0.12;
    u.glowBall.scale.setScalar(pulse);
  }
  if (u.haloRing) {
    u.haloRing.rotation.z -= dt * 1.5;
    const rScale = 0.94 + Math.cos(u.phase * 1.6) * 0.08;
    u.haloRing.scale.setScalar(rScale);
  }

  // Clignotement d'avertissement dans les 5 dernières secondes avant disparition (façon COD)
  const exp = u.drop?.exp || 0;
  if (exp > 0) {
    const rem = exp - nowDate;
    if (rem > 0 && rem < 5000) {
      const freq = rem < 2000 ? 0.028 : 0.014;
      const blinkOn = Math.sin(nowDate * freq) > -0.15;
      u.model.visible = blinkOn;
      if (u.glowBall) u.glowBall.visible = blinkOn;
    } else {
      u.model.visible = true;
      if (u.glowBall) u.glowBall.visible = true;
    }
  }
}
