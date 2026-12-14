/**
 * DeepTalk · Le Refuge — Exploration Alpine 360° & 10 Easter Eggs Philosophiques (V10)
 *
 * Tous les ouvrages d'art sont parfaitement alignés sur les sentiers sculptés dans terrain.js :
 *  1. Grand Pont Suspendu de l'Abîme (-36,-30 -> -60,-52) avec sentier praticable DESSOUS !
 *  2. Tunnel de la Galerie des Cristaux (-68, -74..-104) large (5.6m), lumineux & zéro obstacle !
 *  3. Parcours de Pierres Sautées sur la crique turquoise (-54,-118 -> -26,-138) + Ponton & Barque.
 *  4. Arche du Col du Printemps (-4,-208), Passerelle de l'Aiguille (20,-217 -> 38,-225),
 *     Croix du Pic du D+ (-66,-232) & Panneaux directionnels en bois.
 *  5. 10 Easter Eggs 3D posés sur des clairières planes dédiées (+ Carnet X/10).
 */

import * as THREE from 'three';
import {
  LAKE_Y,
  getTerrainHeight,
  registerWalkableSurface,
  lerp
} from './terrain.js';
import { getPropMat, addBox, createGlowTexture } from './textures.js';

export const LANDMARKS = [
  { id: 'chalet', name: '🏡 Chalet & Terrasse', desc: 'Point de départ chaleureux', x: -0.6, z: -4.6, yaw: 0.08 },
  { id: 'bridge', name: '🌉 Pont Suspendu', desc: "Au-dessus du ravin de l'Ouest", x: -33.5, z: -27.8, yaw: 0.78 },
  { id: 'tunnel', name: '💎 Tunnel des Cristaux', desc: 'Galerie souterraine lumineuse', x: -68.0, z: -70.0, yaw: 0.0 },
  { id: 'pier', name: '⛵ Ponton du Lac', desc: 'Rive sud face aux cimes', x: 4.0, z: -65.0, yaw: 0.0 },
  { id: 'jumps', name: '🪨 Pierres Sautées', desc: 'Parcours de sauts sur la crique', x: -58.0, z: -115.0, yaw: -0.95 },
  { id: 'col', name: '🚩 Col du Printemps', desc: 'Passage entre les deux géants', x: -4.0, z: -204.0, yaw: 0.0 },
  { id: 'pic', name: '🏔️ Sommet Pic du D+', desc: 'Point culminant · 3 420 m', x: -63.0, z: -230.0, yaw: -2.65 },
  { id: 'aiguille', name: '⛰️ Aiguille des Crêtes', desc: 'Crête orientale · 3 185 m', x: 51.0, z: -232.0, yaw: 2.75 }
];

export const EASTER_EGGS = [
  {
    id: 'edelweiss',
    icon: '🌸',
    title: "L'Edelweiss Éternel",
    place: 'Éperon du Ravin Est · 2 140 m',
    hint: 'Suivez le petit sentier à droite du feu de camp vers le premier promontoire.',
    quote:
      "Les fleurs les plus rares ne poussent jamais là où le chemin est facile ; elles choisissent le vent froid, la roche nue, et fleurissent quand même.",
    author: 'Murmure des Alpages',
    x: 28.0,
    z: -20.0
  },
  {
    id: 'tombe',
    icon: '🪦',
    title: "La Stèle de l'Alpiniste Inconnu",
    place: 'Clairière de la Forêt Sud · 2 310 m',
    hint: 'Suivez la boucle boisée derrière le chalet, au milieu des grands sapins.',
    quote:
      "On ne possède rien de ce qu'on accumule ; on n'emporte que les regards échangés, les fous rires sous les étoiles et les silences partagés avec ceux qu'on aime.",
    author: 'Gravé dans la pierre',
    x: 22.0,
    z: 38.0
  },
  {
    id: 'cristal',
    icon: '💎',
    title: 'Le Cœur de Cristal',
    place: 'Tunnel de la Galerie des Cristaux · 1 920 m',
    hint: 'Traversez le Pont Suspendu et entrez dans la galerie souterraine lumineuse.',
    quote:
      "C'est souvent dans les passages les plus sombres, loin du bruit du monde, que l'on finit par entendre ce qui brille vraiment en nous.",
    author: 'Écho de la Galerie',
    x: -66.1,
    z: -89.0
  },
  {
    id: 'barque',
    icon: '⛵',
    title: 'La Barque Oubliée',
    place: 'Ponton du Lac Alpin · 1 780 m',
    hint: "Descendez jusqu'au bout du ponton en bois sur la rive sud du lac turquoise.",
    quote:
      "L'eau calme ne cherche pas à retenir le reflet de la montagne ; elle l'accueille, puis laisse le vent l'effacer. La paix commence quand on cesse de vouloir tout contrôler.",
    author: 'Lettre dans une bouteille',
    x: 4.0,
    z: -79.4,
    fixedY: LAKE_Y + 0.16
  },
  {
    id: 'cairn',
    icon: '🪨',
    title: 'Le Cairn des Voyageurs',
    place: 'Rive Nord · Sortie des Pierres Sautées · 1 795 m',
    hint: 'Rejoignez la rive nord du lac par les Pierres Sautées ou le sentier de la crique.',
    quote:
      "Chaque pierre posée par un inconnu dit la même chose : quelqu'un est passé ici avant toi, a douté comme toi, et a trouvé la force de continuer.",
    author: 'Sagesse des Sentiers',
    x: -22.0,
    z: -144.0
  },
  {
    id: 'arbre',
    icon: '🌳',
    title: "L'Arbre Solitaire du Col",
    place: 'Col du Printemps · 2 410 m',
    hint: "Grimpez les lacets de la montagne d'en face jusqu'à l'arche du Col.",
    quote:
      "Ce n'est pas l'absence de tempête qui rend un arbre solide, c'est la profondeur des racines qu'il a dû creuser pour y survivre.",
    author: 'Souffle du Col',
    x: -10.2,
    z: -207.5
  },
  {
    id: 'sablier',
    icon: '⏳',
    title: 'Le Sablier du Sommet',
    place: 'Sommet du Pic du D+ · 3 420 m',
    hint: 'Suivez la crête ouest depuis le Col jusqu’à la croix du Pic du D+.',
    quote:
      "Vu d'en haut, tout ce qui te semblait immense hier tient dans le creux de la main. Prends de la hauteur avant de juger ta propre vie.",
    author: "Table d'Orientation",
    x: -66.0,
    z: -232.0
  },
  {
    id: 'lanterne',
    icon: '🏮',
    title: 'La Lanterne du Veilleur',
    place: "Sommet de l'Aiguille des Crêtes · 3 185 m",
    hint: "Empruntez la passerelle aérienne à l'Est du Col jusqu'à l'Aiguille.",
    quote:
      "Parfois, tu n'as pas besoin de voir toute la route jusqu'au bout : une seule petite lumière pour éclairer le pas suivant suffit largement.",
    author: 'Carnet du Gardien',
    x: 54.0,
    z: -234.0
  },
  {
    id: 'carnet',
    icon: '📖',
    title: 'Le Carnet sous le Pont',
    place: "Fond du Ravin de l'Abîme · 2 010 m",
    hint: 'Empruntez le petit sentier qui descend dans la gorge, juste sous le Pont Suspendu.',
    quote:
      "Ne crains pas les détours ni les chutes dans la vallée : les plus beaux chapitres d'une vie s'écrivent rarement en ligne droite.",
    author: 'Page manuscrite',
    x: -48.0,
    z: -41.0
  },
  {
    id: 'sanctuaire',
    icon: '✨',
    title: 'Le Cercle des Étoiles',
    place: 'Promontoire Oriental · 2 220 m',
    hint: "Poursuivez le sentier au-delà de l'Edelweiss vers le grand promontoire à l'Est.",
    quote:
      "Nous sommes faits de poussière d'étoiles qui s'est réveillée quelques décennies pour contempler le ciel, aimer fort, et se demander ce que tout cela signifie.",
    author: 'Cercle de Pierres',
    x: 48.0,
    z: -32.0
  }
];

const STORAGE_KEY = 'deeptalk_discovered_eggs_v9';

/**
 * Crée un panneau directionnel en bois gravé (CanvasTexture lisible de près).
 */
function createSignpost(group, matBeam, x, z, yaw, lines) {
  const y = getTerrainHeight(x, z);
  const sg = new THREE.Group();
  sg.position.set(x, y, z);
  sg.rotation.y = yaw;
  addBox(sg, 0.12, 1.95, 0.12, matBeam, 0, 0.96, 0);

  lines.forEach((txt, idx) => {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 84;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(0, 0, 384, 84);
    ctx.strokeStyle = '#331e0f';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 378, 78);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, 192, 43);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const matSign = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.25, 0.05), matSign);
    board.position.set(0.18, 1.72 - idx * 0.30, 0.08);
    board.castShadow = true;
    sg.add(board);
  });
  group.add(sg);
}

export function createExplorationSystem({ scene, interactables, rockMat, onOpenQuote, showToast }) {
  const group = new THREE.Group();
  scene.add(group);

  const discovered = new Set(
    (() => {
      try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(raw) ? raw : [];
      } catch {
        return [];
      }
    })()
  );

  const glowTex = createGlowTexture();
  const matBeam = getPropMat('darkWood', 1, 2, 0.85, 0.03);
  const matPlank = getPropMat('deck', 2, 1, 0.86, 0.035);
  const matStone = getPropMat('stone', 1.6, 1.6, 0.92, 0.05);
  const matRope = new THREE.MeshStandardMaterial({ color: 0xb69567, roughness: 0.95 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.72, roughness: 0.42 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xdca53d, metalness: 0.84, roughness: 0.24 });
  const matLantern = new THREE.MeshStandardMaterial({
    color: 0xffebb8,
    emissive: 0xffa838,
    emissiveIntensity: 1.8,
    roughness: 0.2
  });

  const animatedItems = [];

  function regInteract(mesh, data) {
    mesh.userData = data;
    interactables.push(mesh);
    return mesh;
  }

  function addWarmHalo(parent, x, y, z, size = 1.1, color = 0xffbb55, opacity = 0.42) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    sp.position.set(x, y, z);
    sp.scale.set(size, size, 1);
    parent.add(sp);
    return sp;
  }

  /**
   * Pont suspendu ou passerelle en bois praticable, ancré pile sur les hauteurs sculptées.
   */
  function buildSuspensionBridge(ax, az, bx, bz, { width = 2.75, sag = 1.65, hasTowers = true } = {}) {
    const ay = getTerrainHeight(ax, az) + 0.12;
    const by = getTerrainHeight(bx, bz) + 0.12;
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const rx = -uz;
    const rz = ux;
    const yaw = Math.atan2(dx, dz);

    const bridgeYAt = (t) => lerp(ay, by, t) - sag * 4 * t * (1 - t);

    registerWalkableSurface((px, pz) => {
      const vx = px - ax;
      const vz = pz - az;
      const along = vx * ux + vz * uz;
      if (along < -1.2 || along > len + 1.2) return null;
      const side = Math.abs(vx * rx + vz * rz);
      if (side > width * 0.56) return null;
      const t = Math.max(0, Math.min(1, along / len));
      return bridgeYAt(t) + 0.10;
    });

    const plankCount = Math.max(12, Math.floor(len / 0.46));
    for (let i = 0; i <= plankCount; i++) {
      const t = i / plankCount;
      const px = lerp(ax, bx, t);
      const pz = lerp(az, bz, t);
      const py = bridgeYAt(t);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.11, 0.36), matPlank);
      plank.position.set(px, py, pz);
      plank.rotation.y = yaw;
      const tNext = Math.min(1, t + 0.02);
      const tPrev = Math.max(0, t - 0.02);
      plank.rotation.x = -Math.atan2(bridgeYAt(tNext) - bridgeYAt(tPrev), (tNext - tPrev) * len);
      plank.castShadow = true;
      plank.receiveShadow = true;
      group.add(plank);
    }

    const towerH = hasTowers ? 3.2 : 1.35;
    [[ax, ay, az], [bx, by, bz]].forEach(([tx, ty, tz]) => {
      [-1, 1].forEach((side) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, towerH + 1.6, 8), matBeam);
        post.position.set(tx + rx * side * (width * 0.56), ty + towerH * 0.5 - 0.5, tz + rz * side * (width * 0.56));
        post.castShadow = true;
        group.add(post);
      });
      if (hasTowers) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, 0.18, 0.18), matBeam);
        bar.position.set(tx, ty + towerH - 0.1, tz);
        bar.rotation.y = yaw;
        bar.castShadow = true;
        group.add(bar);
        const lant = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.30, 0.22), matLantern);
        lant.position.set(tx, ty + towerH - 0.44, tz);
        group.add(lant);
        addWarmHalo(group, tx, ty + towerH - 0.44, tz, 1.45, 0xffbb55, 0.48);
      }
    });

    [-1, 1].forEach((side) => {
      const topPts = [];
      const handPts = [];
      const segs = 18;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const cx = lerp(ax, bx, t) + rx * side * (width * 0.54);
        const cz = lerp(az, bz, t) + rz * side * (width * 0.54);
        const deckY = bridgeYAt(t);
        const topY = lerp(ay, by, t) + towerH - (hasTowers ? 1.85 : 0.25) * 4 * t * (1 - t);
        topPts.push(new THREE.Vector3(cx, Math.max(deckY + 1.05, topY), cz));
        handPts.push(new THREE.Vector3(cx, deckY + 1.02, cz));
        if (i > 0 && i < segs && i % 2 === 0) {
          const hVert = Math.max(1.05, topPts[i].y - deckY);
          const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, hVert, 5), matRope);
          hanger.position.set(cx, deckY + hVert * 0.5, cz);
          group.add(hanger);
        }
      }
      if (hasTowers) {
        group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 26, 0.045, 6, false), matRope));
      }
      group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handPts), 26, 0.032, 6, false), matRope));
    });
  }

  // -------------------------------------------------------------------------
  // 1. GRAND PONT SUSPENDU DE L'ABÎME (-36,-30 -> -60,-52)
  // -------------------------------------------------------------------------
  buildSuspensionBridge(-36.0, -30.0, -60.0, -52.0, {
    width: 2.85,
    sag: 1.75,
    hasTowers: true
  });

  // -------------------------------------------------------------------------
  // 2. TUNNEL DE LA GALERIE DES CRISTAUX (x = -68, z = -74..-104)
  // Passage 100 % dégagé (5.6m de large x 4.2m de haut), zéro bloc dans les pieds !
  // -------------------------------------------------------------------------
  {
    const tunX = -68.0;
    const zStart = -74.0;
    const zEnd = -104.0;
    const steps = 15;

    const crystalMatA = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x9333ea,
      emissiveIntensity: 1.4,
      roughness: 0.2
    });
    const crystalMatB = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.3,
      roughness: 0.2
    });
    const darkVaultMat = new THREE.MeshStandardMaterial({
      color: 0x434954,
      roughness: 0.94,
      flatShading: true
    });

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const z = lerp(zStart, zEnd, t);
      const y = getTerrainHeight(tunX, z);

      // Voûte rocheuse large : rayon X = 4.6m, rayon Y = 4.5m -> couloir libre de 5.6m !
      const archSegs = 9;
      for (let a = 0; a <= archSegs; a++) {
        const ang = (a / archSegs) * Math.PI;
        const radX = 4.65 + Math.sin(i * 1.2 + a) * 0.20;
        const radY = 4.60 + Math.cos(i * 0.8 + a) * 0.18;
        const bx = tunX + Math.cos(ang) * radX;
        const by = y + Math.sin(ang) * radY + 0.15;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.72, 0), a % 2 === 0 ? rockMat : darkVaultMat);
        rock.position.set(bx, by, z);
        rock.scale.set(1.05, 0.92, 1.35);
        rock.rotation.set(i * 0.6 + a, a * 0.4, i * 0.3);
        rock.castShadow = true;
        rock.receiveShadow = true;
        group.add(rock);
      }

      // Portiques de soutènement en bois bien espacés (|dx| = 2.95m, hauteur = 3.9m)
      if (i % 3 === 0) {
        addBox(group, 0.24, 4.0, 0.24, matBeam, tunX - 2.95, y + 1.95, z);
        addBox(group, 0.24, 4.0, 0.24, matBeam, tunX + 2.95, y + 1.95, z);
        addBox(group, 6.2, 0.28, 0.28, matBeam, tunX, y + 3.95, z);

        if (i === 0 || i === 6 || i === 12 || i === steps) {
          const side = i % 6 === 0 ? -1 : 1;
          const torch = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), matLantern);
          torch.position.set(tunX + side * 2.68, y + 2.45, z);
          group.add(torch);
          addWarmHalo(group, tunX + side * 2.68, y + 2.45, z, 1.4, 0xffaa44, 0.55);
        }
      }

      // Grappes de cristaux lumineux accrochés sur les parois hautes
      if (i > 1 && i < steps - 1 && i % 2 === 1) {
        const side = i % 4 === 1 ? -1 : 1;
        const cMat = i % 3 === 0 ? crystalMatB : crystalMatA;
        const haloCol = i % 3 === 0 ? 0x38bdf8 : 0xc084fc;
        for (let k = 0; k < 3; k++) {
          const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 + k * 0.08, 0), cMat);
          cr.position.set(tunX + side * (2.95 - k * 0.1), y + 1.5 + k * 0.45, z + (k - 1) * 0.32);
          cr.scale.set(0.55, 1.75, 0.55);
          cr.rotation.z = -side * (0.45 + k * 0.14);
          group.add(cr);
        }
        addWarmHalo(group, tunX + side * 2.6, y + 2.1, z, 1.5, haloCol, 0.35);
      }
    }

    // Lumière douce améthyste au cœur du tunnel (toujours visible, jamais togglée)
    const midY = getTerrainHeight(tunX, -89);
    const crystalLight = new THREE.PointLight(0xb574ff, 2.4, 24, 1.3);
    crystalLight.position.set(tunX, midY + 2.5, -89);
    group.add(crystalLight);
  }

  // -------------------------------------------------------------------------
  // 3. PARCOURS DE PIERRES SAUTÉES SUR LA CRIQUE (-54,-118 -> -26,-138)
  // Pierres généreuses espacées de ~4.0m : super fun et 100 % réussissable !
  // -------------------------------------------------------------------------
  {
    const stones = [
      { x: -53.0, z: -119.0, r: 1.75, y: LAKE_Y + 0.58 },
      { x: -49.2, z: -121.6, r: 1.55, y: LAKE_Y + 0.68 },
      { x: -45.2, z: -124.2, r: 1.60, y: LAKE_Y + 0.85 },
      { x: -41.4, z: -127.0, r: 1.50, y: LAKE_Y + 0.72 },
      { x: -37.5, z: -129.8, r: 1.65, y: LAKE_Y + 0.92 },
      { x: -33.8, z: -132.8, r: 1.52, y: LAKE_Y + 0.78 },
      { x: -30.0, z: -135.8, r: 1.62, y: LAKE_Y + 0.88 },
      { x: -26.2, z: -139.0, r: 1.75, y: LAKE_Y + 0.96 }
    ];

    stones.forEach((st, idx) => {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(st.r, st.r * 1.2, 3.8, 8),
        idx % 2 === 0 ? matStone : rockMat
      );
      pillar.position.set(st.x, st.y - 1.9, st.z);
      pillar.rotation.y = idx * 0.85;
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      group.add(pillar);

      if (idx % 3 === 1) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), matLantern);
        bulb.position.set(st.x + st.r * 0.65, st.y + 0.1, st.z);
        group.add(bulb);
      }

      registerWalkableSurface((px, pz) => {
        if (Math.hypot(px - st.x, pz - st.z) <= st.r * 1.08) return st.y + 0.04;
        return null;
      });
    });
  }

  // -------------------------------------------------------------------------
  // 4. PONTON EN BOIS SUR LA RIVE SUD DU LAC (x = 4, z = -65..-78)
  // -------------------------------------------------------------------------
  {
    const pierX = 4.0;
    const pierY = LAKE_Y + 0.85;
    const z0 = -64.5;
    const z1 = -78.0;

    registerWalkableSurface((px, pz) => {
      if (Math.abs(px - pierX) <= 1.45 && pz <= z0 + 0.6 && pz >= z1 - 0.6) return pierY + 0.08;
      return null;
    });

    addBox(group, 2.6, 0.16, 13.8, matPlank, pierX, pierY, (z0 + z1) * 0.5);
    for (let z = z0; z >= z1; z -= 3.2) {
      [-1.12, 1.12].forEach((ox) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.2, 7), matBeam);
        post.position.set(pierX + ox, pierY - 1.4, z);
        post.castShadow = true;
        group.add(post);
      });
    }
    const pLant = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), matLantern);
    pLant.position.set(pierX - 1.12, pierY + 0.92, z1);
    group.add(pLant);
    addWarmHalo(group, pierX - 1.12, pierY + 0.92, z1, 1.5, 0xffbb55, 0.55);
  }

  // -------------------------------------------------------------------------
  // 5. COL DU PRINTEMPS (ARCHE), PASSERELLE DE L'AIGUILLE & CROIX DU PIC DU D+
  // -------------------------------------------------------------------------
  {
    const cx = -4.0;
    const cz = -208.0;
    const cy = getTerrainHeight(cx, cz);
    addBox(group, 0.24, 3.8, 0.24, matBeam, cx - 2.3, cy + 1.8, cz);
    addBox(group, 0.24, 3.8, 0.24, matBeam, cx + 2.3, cy + 1.8, cz);
    addBox(group, 5.4, 0.26, 0.28, matBeam, cx, cy + 3.65, cz);

    const flagCols = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xf8fafc];
    for (let f = 0; f < 9; f++) {
      const fx = cx - 1.8 + f * 0.45;
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.42),
        new THREE.MeshStandardMaterial({ color: flagCols[f % flagCols.length], side: THREE.DoubleSide, roughness: 0.85 })
      );
      flag.position.set(fx, cy + 3.3, cz);
      group.add(flag);
      animatedItems.push({ type: 'flag', mesh: flag, phase: f * 0.65 });
    }

    // Passerelle aérienne au-dessus de la brèche vers l'Aiguille des Crêtes
    buildSuspensionBridge(20.0, -217.0, 38.0, -225.0, {
      width: 2.35,
      sag: 0.65,
      hasTowers: false
    });

    // Croix Sommitale & plateforme au Pic du D+ (-66, -232)
    const px = -66.0;
    const pz = -232.0;
    const py = getTerrainHeight(px, pz);
    addBox(group, 0.28, 4.8, 0.28, matBeam, px - 2.0, py + 2.2, pz - 1.6);
    addBox(group, 2.2, 0.24, 0.24, matBeam, px - 2.0, py + 3.65, pz - 1.6);
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.9, 0.35, 10), matStone);
    plat.position.set(px, py - 0.05, pz);
    plat.receiveShadow = true;
    group.add(plat);
  }

  // -------------------------------------------------------------------------
  // 6. PANNEAUX DIRECTIONNELS EN BOIS & BALISAGE PAR CAIRNS / LANTERNES
  // -------------------------------------------------------------------------
  createSignpost(group, matBeam, -16.5, -18.5, 0.45, ['← Pont & Tunnel', '↓ Lac & Ponton']);
  createSignpost(group, matBeam, -26.5, -26.5, 0.55, ['↑ Grand Pont', '↓ Fond du Ravin']);
  createSignpost(group, matBeam, -25.0, -146.0, 0.15, ['↑ Col du Printemps', '← Pierres Sautées']);
  createSignpost(group, matBeam, -1.0, -206.0, 0.05, ['← Pic du D+', '→ Aiguille Crêtes']);
  createSignpost(group, matBeam, 13.0, -10.0, -0.55, ['→ Edelweiss & Est', '↓ Forêt Sud']);

  const trailWaypoints = [
    [-22, -21],
    [-64, -63],
    [-64, -109],
    [-62, -138],
    [-2, -36],
    [12, -50],
    [10, -155],
    [36, -169],
    [4, -183],
    [-26, -196],
    [-36, -219],
    [10, -213],
    [56, -150],
    [68, -120],
    [70, -86],
    [62, -54],
    [38, -26],
    [18, 12],
    [-8, 32]
  ];

  trailWaypoints.forEach(([wx, wz], idx) => {
    const wy = getTerrainHeight(wx, wz);
    const cairn = new THREE.Group();
    cairn.position.set(wx + 2.3, wy, wz);
    [0.32, 0.24, 0.16, 0.10].forEach((r, k) => {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      s.scale.set(1.2, 0.62, 1.1);
      s.position.y = 0.12 + k * 0.19;
      s.castShadow = true;
      cairn.add(s);
    });
    if (idx % 2 === 0) {
      addBox(cairn, 0.09, 1.35, 0.09, matBeam, 0.55, 0.65, 0);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 7), matLantern);
      bulb.position.set(0.55, 1.38, 0);
      cairn.add(bulb);
      addWarmHalo(cairn, 0.55, 1.38, 0, 0.9, 0xffbb55, 0.42);
    }
    group.add(cairn);
  });

  // -------------------------------------------------------------------------
  // 7. LES 10 EASTER EGGS 3D UNIQUES (POSÉS SUR CLAIRIÈRES PLANES)
  // -------------------------------------------------------------------------
  const eggGlowSprites = new Map();

  function buildEasterEggMesh(egg) {
    const eg = new THREE.Group();
    const ey = typeof egg.fixedY === 'number' ? egg.fixedY : getTerrainHeight(egg.x, egg.z);
    eg.position.set(egg.x, ey, egg.z);
    group.add(eg);

    if (egg.id === 'edelweiss') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), rockMat);
      rock.scale.set(1.3, 0.7, 1.1);
      rock.position.y = 0.22;
      eg.add(rock);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.62, 6), new THREE.MeshStandardMaterial({ color: 0x3b7a36 }));
      stem.position.y = 0.72;
      eg.add(stem);
      const petMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xe2e8f0, emissiveIntensity: 0.6, roughness: 0.4 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 5), petMat);
        p.position.set(Math.cos(a) * 0.14, 1.04, Math.sin(a) * 0.14);
        p.rotation.z = -Math.cos(a) * 1.35;
        p.rotation.x = Math.sin(a) * 1.35;
        eg.add(p);
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), matLantern);
      core.position.y = 1.06;
      eg.add(core);
    } else if (egg.id === 'tombe') {
      addBox(eg, 1.05, 0.22, 0.65, matStone, 0, 0.11, 0);
      addBox(eg, 0.78, 1.28, 0.22, matStone, 0, 0.84, 0);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.22, 14, 1, false, 0, Math.PI), matStone);
      cap.rotation.x = Math.PI / 2;
      cap.rotation.z = Math.PI / 2;
      cap.position.set(0, 1.48, 0);
      eg.add(cap);
      addBox(eg, 0.18, 0.26, 0.18, matLantern, 0.52, 0.32, 0.26, false);
      const flMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x3b82f6, emissiveIntensity: 0.4 });
      [-0.3, -0.1, 0.15].forEach((fx) => {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 7), flMat);
        fl.position.set(fx, 0.26, 0.36);
        eg.add(fl);
      });
    } else if (egg.id === 'cristal') {
      const matC = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0xa855f7,
        emissiveIntensity: 1.7,
        roughness: 0.16
      });
      [
        [0, 0.85, 0, 0.26, 1.65, 0, 0],
        [-0.32, 0.58, 0.15, 0.18, 1.15, 0.28, 0.2],
        [0.28, 0.62, -0.14, 0.20, 1.25, -0.32, -0.15]
      ].forEach(([cx, cy, cz, r, h, rz, rx]) => {
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), matC);
        m.position.set(cx, cy, cz);
        m.scale.set(1, (h / r) * 0.45, 1);
        m.rotation.set(rx, 0.5, rz);
        eg.add(m);
      });
      animatedItems.push({ type: 'bob', mesh: eg, baseY: ey, amp: 0.05, spd: 2.2 });
    } else if (egg.id === 'barque') {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.36, 2.75), matBeam);
      hull.position.y = 0.18;
      eg.add(hull);
      addBox(eg, 1.25, 0.08, 0.35, matPlank, 0, 0.36, 0, false);
      addBox(eg, 0.18, 0.24, 0.18, matLantern, 0, 0.52, -0.75, false);
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.06, 0.26, 8),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
      );
      bottle.position.set(0.25, 0.48, 0.12);
      bottle.rotation.z = 0.65;
      eg.add(bottle);
      animatedItems.push({ type: 'boat', mesh: eg, baseY: ey });
    } else if (egg.id === 'cairn') {
      let cy = 0.18;
      [0.52, 0.43, 0.35, 0.28, 0.22, 0.16, 0.12].forEach((r, k) => {
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), k === 6 ? matLantern : matStone);
        s.scale.set(1.25, 0.58, 1.15);
        s.position.set((k % 2 === 0 ? 1 : -1) * 0.02, cy, 0);
        s.castShadow = true;
        eg.add(s);
        cy += r * 0.95;
      });
    } else if (egg.id === 'arbre') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.8, 8), matBeam);
      trunk.position.set(0, 1.35, 0);
      trunk.rotation.z = -0.18;
      trunk.castShadow = true;
      eg.add(trunk);
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.28, roughness: 0.8 });
      [
        [0.45, 2.6, 0, 1.1],
        [0.85, 3.1, 0.25, 0.85],
        [-0.2, 2.9, -0.2, 0.75]
      ].forEach(([cx, cy, cz, r]) => {
        const f = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), goldMat);
        f.position.set(cx, cy, cz);
        f.scale.set(1.25, 0.68, 1.05);
        f.castShadow = true;
        eg.add(f);
      });
    } else if (egg.id === 'sablier') {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.95, 10), matStone);
      ped.position.y = 0.47;
      eg.add(ped);
      addBox(eg, 0.48, 0.06, 0.48, matBrass, 0, 0.98, 0);
      addBox(eg, 0.48, 0.06, 0.48, matBrass, 0, 1.66, 0);
      const glassTop = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 12), matLantern);
      glassTop.rotation.x = Math.PI;
      glassTop.position.y = 1.48;
      eg.add(glassTop);
      const glassBot = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 12), matLantern);
      glassBot.position.y = 1.16;
      eg.add(glassBot);
      [-0.18, 0.18].forEach((ox) => addBox(eg, 0.04, 0.68, 0.04, matBrass, ox, 1.32, 0));
    } else if (egg.id === 'lanterne') {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.4, 8), matStone);
      pil.position.y = 0.7;
      eg.add(pil);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 8), matLantern);
      cage.position.y = 1.68;
      eg.add(cage);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.32, 8), matIron);
      roof.position.y = 2.12;
      eg.add(roof);
      addWarmHalo(eg, 0, 1.72, 0, 2.2, 0xffbe55, 0.58);
    } else if (egg.id === 'carnet') {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.64, 0.45, 7), matStone);
      st.position.y = 0.22;
      eg.add(st);
      const cover = addBox(eg, 0.56, 0.04, 0.38, matBeam, 0, 0.47, 0, false);
      cover.rotation.y = 0.3;
      const page = addBox(
        eg,
        0.50,
        0.045,
        0.33,
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.4 }),
        0,
        0.49,
        0,
        false
      );
      page.rotation.y = 0.3;
    } else if (egg.id === 'sanctuaire') {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const menhir = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.34, 1.9 + (i % 2) * 0.45, 6), matStone);
        menhir.position.set(Math.cos(a) * 2.1, 0.95, Math.sin(a) * 2.1);
        menhir.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.06;
        menhir.castShadow = true;
        eg.add(menhir);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 10, 28), matBrass);
      ring.position.y = 1.42;
      eg.add(ring);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), matLantern);
      orb.position.y = 1.42;
      eg.add(orb);
      animatedItems.push({ type: 'spin', mesh: ring });
    }

    const isFound = discovered.has(egg.id);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: isFound ? 0x34d399 : 0xfbbf24,
        transparent: true,
        opacity: isFound ? 0.35 : 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    halo.scale.set(2.2, 2.2, 1);
    halo.position.y = 1.45;
    eg.add(halo);
    eggGlowSprites.set(egg.id, halo);
    animatedItems.push({ type: 'pulse', mesh: halo, phase: Math.random() * 6.28 });

    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.05;
    eg.add(hit);
    regInteract(hit, {
      interactType: 'easter_egg',
      eggId: egg.id,
      label: `${egg.icon} Observer « ${egg.title} » [Clic / F]`
    });
  }

  EASTER_EGGS.forEach(buildEasterEggMesh);

  function saveDiscovered() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(discovered)));
    } catch {}
  }

  function updateDiscoveryUI() {
    const countEl = document.getElementById('hud-secrets-count');
    if (countEl) countEl.textContent = `${discovered.size}/${EASTER_EGGS.length}`;
    const invCountEl = document.getElementById('inv-secrets-count');
    if (invCountEl) invCountEl.textContent = `${discovered.size} / ${EASTER_EGGS.length}`;
    const gridEl = document.getElementById('inv-secrets-list');
    if (!gridEl) return;

    gridEl.innerHTML = EASTER_EGGS.map((egg) => {
      if (discovered.has(egg.id)) {
        return `
          <button data-read-egg="${egg.id}" class="read-egg-btn text-left p-3 rounded-2xl bg-amber-400/10 border border-amber-400/30 hover:bg-amber-400/15 transition">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-amber-300">${egg.icon} ${egg.title}</span>
              <span class="text-[10px] text-emerald-300 font-mono">DÉCOUVERT</span>
            </div>
            <div class="text-[11px] text-white/60 mt-0.5">${egg.place}</div>
            <div class="text-[11px] text-white/85 italic mt-1.5 line-clamp-2">« ${egg.quote} »</div>
          </button>
        `;
      }
      return `
        <div class="p-3 rounded-2xl bg-white/[0.03] border border-white/10 opacity-75">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-white/70">🔒 Secret à découvrir</span>
            <span class="text-[10px] text-white/40 font-mono">???</span>
          </div>
          <div class="text-[11px] text-white/55 mt-1">Indice : ${egg.hint}</div>
        </div>
      `;
    }).join('');
  }

  function inspectEasterEgg(eggId) {
    const egg = EASTER_EGGS.find((e) => e.id === eggId);
    if (!egg) return;
    const isNew = !discovered.has(egg.id);
    if (isNew) {
      discovered.add(egg.id);
      saveDiscovered();
      const halo = eggGlowSprites.get(egg.id);
      if (halo) {
        halo.material.color.set(0x34d399);
        halo.material.opacity = 0.35;
      }
      showToast(`✨ Nouvelle pensée découverte (${discovered.size}/${EASTER_EGGS.length}) !`);
    }
    updateDiscoveryUI();
    if (onOpenQuote) onOpenQuote(egg, isNew, discovered.size, EASTER_EGGS.length);
  }

  function update(dt, elapsed) {
    for (let i = 0; i < animatedItems.length; i++) {
      const it = animatedItems[i];
      if (it.type === 'flag') {
        it.mesh.rotation.y = Math.sin(elapsed * 3.8 + it.phase) * 0.28;
        it.mesh.rotation.x = Math.cos(elapsed * 2.7 + it.phase) * 0.14;
      } else if (it.type === 'boat') {
        it.mesh.position.y = it.baseY + Math.sin(elapsed * 1.4) * 0.08;
        it.mesh.rotation.z = Math.sin(elapsed * 1.1) * 0.045;
        it.mesh.rotation.x = Math.cos(elapsed * 0.9) * 0.03;
      } else if (it.type === 'bob') {
        it.mesh.position.y = it.baseY + Math.sin(elapsed * it.spd) * it.amp;
      } else if (it.type === 'spin') {
        it.mesh.rotation.y += dt * 0.85;
        it.mesh.rotation.x = Math.sin(elapsed * 0.9) * 0.35;
      } else if (it.type === 'pulse') {
        const s = 1.9 + Math.sin(elapsed * 2.4 + it.phase) * 0.38;
        it.mesh.scale.set(s, s, 1);
      }
    }
  }

  updateDiscoveryUI();

  return {
    inspectEasterEgg,
    updateDiscoveryUI,
    getDiscoveredCount: () => discovered.size,
    update
  };
}
