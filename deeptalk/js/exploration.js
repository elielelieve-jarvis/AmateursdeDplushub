/**
 * DeepTalk · Le Refuge — Système d'Exploration Alpine & Easter Eggs Philosophiques (V9)
 *
 * Construit toute l'aventure sur le massif :
 *  1. Le Grand Pont Suspendu de l'Abîme (câbles caténaires, planches courbées, tours bois & lanternes).
 *  2. Le Tunnel de la Galerie des Cristaux (arche rocheuse de 30m, boisages, cristaux lumineux & torches).
 *  3. Le Passage des Pierres Sautées du Lac (9 pierres plates au-dessus de l'eau turquoise) + Ponton & Barque.
 *  4. L'Arche du Col du Printemps, la Croix du Pic du D+, les Drapeaux alpins & la Passerelle de Crête.
 *  5. Balisage naturel par cairns, panneaux directionnels & lanternes de sentier.
 *  6. 10 Easter Eggs 3D poétiques révélant des citations profondes sur la vie (+ Carnet persistant X/10).
 */

import * as THREE from 'three';
import {
  LAKE_Y,
  getTerrainHeight,
  registerWalkableSurface,
  lerp
} from './terrain.js';
import { getPropMat, addBox, createGlowTexture } from './textures.js';

// =========================================================================
// CATALOGUE DES 10 EASTER EGGS PHILOSOPHIQUES & POINTS DE TÉLÉPORTATION
// =========================================================================
export const LANDMARKS = [
  { id: 'chalet', name: '🏡 Chalet & Terrasse', desc: 'Point de départ chaleureux', x: -0.6, z: -4.6, yaw: 0.08 },
  { id: 'bridge', name: '🌉 Pont Suspendu', desc: "Au-dessus du ravin de l'Ouest", x: -31.5, z: -24.5, yaw: 0.72 },
  { id: 'tunnel', name: '💎 Tunnel des Cristaux', desc: 'Galerie souterraine lumineuse', x: -72, z: -80, yaw: 0.0 },
  { id: 'pier', name: '⛵ Ponton du Lac', desc: 'Rive sud face aux cimes', x: 2, z: -70, yaw: 0.05 },
  { id: 'jumps', name: '🪨 Pierres Sautées', desc: 'Parcours de sauts sur la crique', x: -57, z: -117, yaw: -0.82 },
  { id: 'col', name: '🚩 Col du Printemps', desc: 'Passage entre les deux géants', x: -5, z: -208, yaw: 0.0 },
  { id: 'pic', name: '🏔️ Sommet Pic du D+', desc: 'Point culminant · 3 420 m', x: -71, z: -232, yaw: -2.75 },
  { id: 'aiguille', name: '⛰️ Aiguille des Crêtes', desc: 'Crête orientale · 3 185 m', x: 55, z: -238, yaw: 2.85 }
];

export const EASTER_EGGS = [
  {
    id: 'edelweiss',
    icon: '🌸',
    title: "L'Edelweiss Éternel",
    place: 'Éperon du Ravin Est · 2 140 m',
    hint: 'Cherchez une fleur lumineuse sur les rochers à droite du feu de camp.',
    quote:
      "Les fleurs les plus rares ne poussent jamais là où le chemin est facile ; elles choisissent le vent froid, la roche nue, et fleurissent quand même.",
    author: 'Murmure des Alpages',
    x: 28,
    z: -22
  },
  {
    id: 'tombe',
    icon: '🪦',
    title: "La Stèle de l'Alpiniste Inconnu",
    place: 'Clairière de la Forêt Sud · 2 310 m',
    hint: 'Suivez le petit sentier boisé derrière le chalet, au milieu des sapins.',
    quote:
      "On ne possède rien de ce qu'on accumule ; on n'emporte que les regards échangés, les fous rires sous les étoiles et les silences partagés avec ceux qu'on aime.",
    author: 'Gravé dans la pierre',
    x: 24,
    z: 44
  },
  {
    id: 'cristal',
    icon: '💎',
    title: 'Le Cœur de Cristal',
    place: 'Tunnel de la Galerie des Cristaux · 1 920 m',
    hint: 'Traversez le Pont Suspendu et entrez dans le tunnel creusé sous la roche.',
    quote:
      "C'est souvent dans les passages les plus sombres, loin du bruit du monde, que l'on finit par entendre ce qui brille vraiment en nous.",
    author: 'Écho de la Galerie',
    x: -70.6,
    z: -99
  },
  {
    id: 'barque',
    icon: '⛵',
    title: 'La Barque Oubliée',
    place: 'Ponton du Lac Alpin · 1 780 m',
    hint: "Descendez jusqu'au bout du ponton en bois sur la rive sud du lac.",
    quote:
      "L'eau calme ne cherche pas à retenir le reflet de la montagne ; elle l'accueille, puis laisse le vent l'effacer. La paix commence quand on cesse de vouloir tout contrôler.",
    author: 'Lettre dans une bouteille',
    x: 2.0,
    z: -80.4,
    fixedY: LAKE_Y + 0.25
  },
  {
    id: 'cairn',
    icon: '🪨',
    title: 'Le Cairn des Voyageurs',
    place: 'Rive Nord · Sortie des Pierres Sautées · 1 795 m',
    hint: 'Réussissez la traversée en sautant de pierre en pierre sur la crique du lac.',
    quote:
      "Chaque pierre posée par un inconnu dit la même chose : quelqu'un est passé ici avant toi, a douté comme toi, et a trouvé la force de continuer.",
    author: 'Sagesse des Sentiers',
    x: -20,
    z: -152
  },
  {
    id: 'arbre',
    icon: '🌳',
    title: "L'Arbre Solitaire du Col",
    place: 'Col du Printemps · 2 410 m',
    hint: 'Grimpez les lacets de la montagne d’en face jusqu’à l’arche du Col.',
    quote:
      "Ce n'est pas l'absence de tempête qui rend un arbre solide, c'est la profondeur des racines qu'il a dû creuser pour y survivre.",
    author: 'Souffle du Col',
    x: -10.5,
    z: -211
  },
  {
    id: 'sablier',
    icon: '⏳',
    title: 'Le Sablier du Sommet',
    place: 'Sommet du Pic du D+ · 3 420 m',
    hint: 'Atteignez le plus haut sommet à gauche, au pied de la croix alpine.',
    quote:
      "Vu d'en haut, tout ce qui te semblait immense hier tient dans le creux de la main. Prends de la hauteur avant de juger ta propre vie.",
    author: 'Table d’Orientation',
    x: -74,
    z: -236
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
    x: 58,
    z: -242
  },
  {
    id: 'carnet',
    icon: '📖',
    title: 'Le Carnet sous le Pont',
    place: "Fond du Ravin de l'Abîme · 2 010 m",
    hint: 'Osez descendre tout au fond du ravin, directement sous le Grand Pont Suspendu.',
    quote:
      "Ne crains pas les détours ni les chutes dans la vallée : les plus beaux chapitres d'une vie s'écrivent rarement en ligne droite.",
    author: 'Page manuscrite',
    x: -48,
    z: -41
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
    x: 48,
    z: -32
  }
];

const STORAGE_KEY = 'deeptalk_discovered_eggs_v9';

export function createExplorationSystem({ scene, interactables, rockMat, onOpenQuote, showToast }) {
  const group = new THREE.Group();
  scene.add(group);

  // Chargement des secrets déjà découverts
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
    emissiveIntensity: 2.3,
    roughness: 0.2
  });

  const animatedItems = []; // Objets animés doucement (cristaux, drapeaux, halos, barque)

  function regInteract(mesh, data) {
    mesh.userData = data;
    interactables.push(mesh);
    return mesh;
  }

  /**
   * Helper : crée un pont suspendu ou une passerelle en bois praticable entre A et B.
   */
  function buildSuspensionBridge(ax, az, bx, bz, { width = 2.6, sag = 2.1, hasTowers = true, name = 'Pont' } = {}) {
    const ay = getTerrainHeight(ax, az) + 0.15;
    const by = getTerrainHeight(bx, bz) + 0.15;
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const rx = -uz; // Perpendiculaire droite
    const rz = ux;
    const yaw = Math.atan2(dx, dz);

    const bridgeYAt = (t) => lerp(ay, by, t) - sag * 4 * t * (1 - t);

    // Enregistrement de la surface praticable dans terrain.js !
    registerWalkableSurface((px, pz) => {
      const vx = px - ax;
      const vz = pz - az;
      const along = vx * ux + vz * uz;
      if (along < -1.0 || along > len + 1.0) return null;
      const side = Math.abs(vx * rx + vz * rz);
      if (side > width * 0.54) return null;
      const t = Math.max(0, Math.min(1, along / len));
      return bridgeYAt(t) + 0.12;
    });

    // Planches en bois légèrement espacées le long de la courbe caténaire
    const plankCount = Math.max(12, Math.floor(len / 0.48));
    for (let i = 0; i <= plankCount; i++) {
      const t = i / plankCount;
      const px = lerp(ax, bx, t);
      const pz = lerp(az, bz, t);
      const py = bridgeYAt(t);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.11, 0.36), matPlank);
      plank.position.set(px, py, pz);
      plank.rotation.y = yaw;
      // Légère inclinaison suivant la pente locale du pont
      const tNext = Math.min(1, t + 0.02);
      const tPrev = Math.max(0, t - 0.02);
      const slopeAng = Math.atan2(bridgeYAt(tNext) - bridgeYAt(tPrev), (tNext - tPrev) * len);
      plank.rotation.x = -slopeAng;
      plank.castShadow = true;
      plank.receiveShadow = true;
      group.add(plank);
    }

    // Tours d'ancrage en bois & lanternes chaudes aux deux bouts
    const towerH = hasTowers ? 3.2 : 1.35;
    [[ax, ay, az], [bx, by, bz]].forEach(([tx, ty, tz]) => {
      [-1, 1].forEach((side) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, towerH + 1.6, 8), matBeam);
        post.position.set(tx + rx * side * (width * 0.56), ty + towerH * 0.5 - 0.5, tz + rz * side * (width * 0.56));
        post.castShadow = true;
        group.add(post);
      });
      if (hasTowers) {
        // Traverse supérieure & lanterne
        const bar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, 0.18, 0.18), matBeam);
        bar.position.set(tx, ty + towerH - 0.1, tz);
        bar.rotation.y = yaw;
        bar.castShadow = true;
        group.add(bar);

        const lant = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.30, 0.22), matLantern);
        lant.position.set(tx, ty + towerH - 0.44, tz);
        group.add(lant);
        const ptL = new THREE.PointLight(0xffb454, 1.8, 16, 1.5);
        ptL.position.set(tx, ty + towerH - 0.5, tz);
        group.add(ptL);
      }
    });

    // Câbles porteurs caténaires + garde-corps latéraux + suspentes verticales
    [-1, 1].forEach((side) => {
      const topPts = [];
      const handPts = [];
      const segs = 18;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const cx = lerp(ax, bx, t) + rx * side * (width * 0.54);
        const cz = lerp(az, bz, t) + rz * side * (width * 0.54);
        const deckY = bridgeYAt(t);
        const topY = lerp(ay, by, t) + towerH - (hasTowers ? 2.1 : 0.3) * 4 * t * (1 - t);
        topPts.push(new THREE.Vector3(cx, Math.max(deckY + 1.05, topY), cz));
        handPts.push(new THREE.Vector3(cx, deckY + 1.02, cz));

        // Suspentes verticales tous les 2 segments
        if (i > 0 && i < segs && i % 2 === 0) {
          const hVert = Math.max(1.05, topPts[i].y - deckY);
          const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, hVert, 5), matRope);
          hanger.position.set(cx, deckY + hVert * 0.5, cz);
          group.add(hanger);
        }
      }
      if (hasTowers) {
        const topCurve = new THREE.CatmullRomCurve3(topPts);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(topCurve, 28, 0.045, 6, false), matRope));
      }
      const handCurve = new THREE.CatmullRomCurve3(handPts);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(handCurve, 28, 0.032, 6, false), matRope));
    });

    return { name };
  }

  // -------------------------------------------------------------------------
  // 1. GRAND PONT SUSPENDU DE L'ABÎME (-34, -26) -> (-62, -56)
  // -------------------------------------------------------------------------
  buildSuspensionBridge(-34, -26, -62, -56, {
    width: 2.75,
    sag: 2.35,
    hasTowers: true,
    name: "Pont Suspendu de l'Abîme"
  });

  // -------------------------------------------------------------------------
  // 2. TUNNEL DE LA GALERIE DES CRISTAUX (x = -72, z = -84..-114)
  // -------------------------------------------------------------------------
  {
    const tunX = -72;
    const zStart = -84;
    const zEnd = -114;
    const steps = 16;

    const crystalMatA = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x9333ea,
      emissiveIntensity: 1.8,
      roughness: 0.18,
      metalness: 0.2
    });
    const crystalMatB = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.6,
      roughness: 0.18,
      metalness: 0.2
    });
    const darkVaultMat = new THREE.MeshStandardMaterial({
      color: 0x3b4048,
      roughness: 0.95,
      flatShading: true
    });

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const z = lerp(zStart, zEnd, t);
      const y = getTerrainHeight(tunX, z);

      // Voûte rocheuse épaisse en arc (9 blocs organiques par anneau)
      const archSegs = 9;
      for (let a = 0; a <= archSegs; a++) {
        const ang = (a / archSegs) * Math.PI;
        const radX = 3.55 + Math.sin(i * 1.3 + a) * 0.25;
        const radY = 3.85 + Math.cos(i * 0.9 + a) * 0.2;
        const bx = tunX + Math.cos(ang) * radX;
        const by = y + Math.sin(ang) * radY + 0.15;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), a % 2 === 0 ? rockMat : darkVaultMat);
        rock.position.set(bx, by, z);
        rock.scale.set(1.15, 0.95, 1.45);
        rock.rotation.set(i * 0.7 + a, a * 0.5, i * 0.3);
        rock.castShadow = true;
        rock.receiveShadow = true;
        group.add(rock);
      }

      // Portiques de soutènement en bois de mineur tous les 3 anneaux
      if (i % 3 === 0) {
        addBox(group, 0.24, 3.6, 0.24, matBeam, tunX - 2.35, y + 1.8, z);
        addBox(group, 0.24, 3.6, 0.24, matBeam, tunX + 2.35, y + 1.8, z);
        addBox(group, 5.1, 0.26, 0.28, matBeam, tunX, y + 3.52, z);

        // Torche murale chaude à l'entrée, au milieu et à la sortie
        if (i === 0 || i === 6 || i === 12 || i === steps) {
          const side = i % 6 === 0 ? -1 : 1;
          const torch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), matLantern);
          torch.position.set(tunX + side * 2.1, y + 2.35, z);
          group.add(torch);
          const tl = new THREE.PointLight(0xffa84c, 2.2, 14, 1.5);
          tl.position.set(tunX + side * 1.9, y + 2.35, z);
          group.add(tl);
        }
      }

      // Grappes de cristaux lumineux accrochés aux parois intérieures
      if (i > 1 && i < steps - 1 && i % 2 === 1) {
        const side = i % 4 === 1 ? -1 : 1;
        const cMat = i % 3 === 0 ? crystalMatB : crystalMatA;
        for (let k = 0; k < 3; k++) {
          const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 + k * 0.08, 0), cMat);
          cr.position.set(tunX + side * (2.35 - k * 0.12), y + 1.2 + k * 0.45, z + (k - 1) * 0.35);
          cr.scale.set(0.55, 1.75, 0.55);
          cr.rotation.z = -side * (0.45 + k * 0.15);
          group.add(cr);
        }
      }
    }

    // Lumière violette mystique au cœur du tunnel
    const midY = getTerrainHeight(tunX, -99);
    const crystalLight = new THREE.PointLight(0xa855f7, 2.6, 18, 1.4);
    crystalLight.position.set(tunX, midY + 2.1, -99);
    group.add(crystalLight);
  }

  // -------------------------------------------------------------------------
  // 3. PARCOURS DE PIERRES SAUTÉES SUR LE LAC (-58,-118) -> (-20,-152)
  // -------------------------------------------------------------------------
  {
    const stones = [
      { x: -54.0, z: -121.5, r: 1.55, y: LAKE_Y + 0.55 },
      { x: -50.2, z: -124.8, r: 1.35, y: LAKE_Y + 0.65 },
      { x: -46.0, z: -127.6, r: 1.40, y: LAKE_Y + 0.85 },
      { x: -42.2, z: -131.5, r: 1.28, y: LAKE_Y + 0.70 },
      { x: -38.0, z: -134.8, r: 1.50, y: LAKE_Y + 0.95 },
      { x: -34.2, z: -138.8, r: 1.30, y: LAKE_Y + 0.72 },
      { x: -30.2, z: -142.2, r: 1.42, y: LAKE_Y + 0.90 },
      { x: -26.4, z: -145.6, r: 1.32, y: LAKE_Y + 0.78 },
      { x: -22.8, z: -149.0, r: 1.55, y: LAKE_Y + 0.95 }
    ];

    stones.forEach((st, idx) => {
      // Pilier de granit plat émergeant de l'eau turquoise
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(st.r, st.r * 1.22, 3.8, 8),
        idx % 2 === 0 ? matStone : rockMat
      );
      pillar.position.set(st.x, st.y - 1.9, st.z);
      pillar.rotation.y = idx * 0.9;
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      group.add(pillar);

      // Petit anneau discret de mousse / balise sur une pierre sur trois
      if (idx % 3 === 1) {
        const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), matLantern);
        pebble.position.set(st.x + st.r * 0.68, st.y + 0.1, st.z);
        group.add(pebble);
      }

      // Surface praticable de saut !
      registerWalkableSurface((px, pz) => {
        if (Math.hypot(px - st.x, pz - st.z) <= st.r * 1.04) {
          return st.y + 0.04;
        }
        return null;
      });
    });
  }

  // -------------------------------------------------------------------------
  // 4. PONTON EN BOIS SUR LA RIVE SUD DU LAC (x = 2, z = -68..-79)
  // -------------------------------------------------------------------------
  {
    const pierX = 2.0;
    const pierY = LAKE_Y + 0.85;
    const z0 = -68;
    const z1 = -79;

    registerWalkableSurface((px, pz) => {
      if (Math.abs(px - pierX) <= 1.35 && pz <= z0 + 0.5 && pz >= z1 - 0.5) {
        return pierY + 0.08;
      }
      return null;
    });

    addBox(group, 2.5, 0.16, 11.4, matPlank, pierX, pierY, (z0 + z1) * 0.5);
    for (let z = z0; z >= z1; z -= 2.75) {
      [-1.08, 1.08].forEach((ox) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.2, 7), matBeam);
        post.position.set(pierX + ox, pierY - 1.4, z);
        post.castShadow = true;
        group.add(post);
      });
    }
    // Lanterne au bout du ponton
    const pLant = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.2), matLantern);
    pLant.position.set(pierX - 1.08, pierY + 0.92, z1);
    group.add(pLant);
    const pLight = new THREE.PointLight(0xffb454, 1.8, 15, 1.4);
    pLight.position.set(pierX - 1.08, pierY + 0.95, z1);
    group.add(pLight);
  }

  // -------------------------------------------------------------------------
  // 5. COL DU PRINTEMPS (ARCHE), SOMMET PIC DU D+ & PASSERELLE DE CRÊTE EST
  // -------------------------------------------------------------------------
  {
    // Arche en bois alpin au Col du Printemps (-5, -212)
    const cx = -5;
    const cz = -212;
    const cy = getTerrainHeight(cx, cz);
    addBox(group, 0.24, 3.8, 0.24, matBeam, cx - 2.2, cy + 1.8, cz);
    addBox(group, 0.24, 3.8, 0.24, matBeam, cx + 2.2, cy + 1.8, cz);
    addBox(group, 5.2, 0.26, 0.28, matBeam, cx, cy + 3.65, cz);

    // Guirlande de petits drapeaux de montagne colorés tendue sous l'arche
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

    // Passerelle aérienne sur la crête vers l'Aiguille des Crêtes (18, -222 -> 34, -230)
    buildSuspensionBridge(18, -222, 34, -230, {
      width: 2.1,
      sag: 0.75,
      hasTowers: false,
      name: "Passerelle de l'Aiguille"
    });

    // Grande Croix Sommitale en bois & laiton au Pic du D+ (-74, -236)
    const px = -74;
    const pz = -236;
    const py = getTerrainHeight(px, pz);
    addBox(group, 0.28, 4.8, 0.28, matBeam, px - 1.8, py + 2.2, pz - 1.5);
    addBox(group, 2.2, 0.24, 0.24, matBeam, px - 1.8, py + 3.65, pz - 1.5);
    // Petite plateforme d'observation au sommet
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.35, 10), matStone);
    plat.position.set(px, py - 0.05, pz);
    plat.receiveShadow = true;
    group.add(plat);
  }

  // -------------------------------------------------------------------------
  // 6. BALISAGE DES SENTIERS (CAIRNS EMPILÉS & LANTERNES GUIDE)
  // -------------------------------------------------------------------------
  const trailWaypoints = [
    [-22, -20],
    [-67, -70],
    [-66, -116],
    [-10, -42],
    [-8, -162],
    [4, -172],
    [-16, -188],
    [-22, -218],
    [-52, -228],
    [10, -218],
    [44, -236],
    [16, 8],
    [22, 28],
    [18, -14],
    [38, -27]
  ];

  trailWaypoints.forEach(([wx, wz], idx) => {
    const wy = getTerrainHeight(wx, wz);
    const cairn = new THREE.Group();
    cairn.position.set(wx, wy, wz);
    // 4 galets empilés
    [0.34, 0.25, 0.17, 0.10].forEach((r, k) => {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      s.scale.set(1.2, 0.62, 1.1);
      s.position.y = 0.12 + k * 0.20;
      s.castShadow = true;
      cairn.add(s);
    });
    // Petit poteau-lanterne tous les 3 cairns pour guider même de nuit !
    if (idx % 3 === 0) {
      addBox(cairn, 0.09, 1.35, 0.09, matBeam, 0.65, 0.65, 0);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 7), matLantern);
      bulb.position.set(0.65, 1.38, 0);
      cairn.add(bulb);
    }
    group.add(cairn);
  });

  // -------------------------------------------------------------------------
  // 7. CONSTRUCTION DES 10 EASTER EGGS 3D UNIQUES + HALO LUMINEUX
  // -------------------------------------------------------------------------
  const eggGlowSprites = new Map();

  function buildEasterEggMesh(egg) {
    const eg = new THREE.Group();
    const ey = typeof egg.fixedY === 'number' ? egg.fixedY : getTerrainHeight(egg.x, egg.z);
    eg.position.set(egg.x, ey, egg.z);
    group.add(eg);

    if (egg.id === 'edelweiss') {
      // Rocher moussu + grande fleur d'Edelweiss étoilée lumineuse
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), rockMat);
      rock.scale.set(1.3, 0.7, 1.1);
      rock.position.y = 0.22;
      eg.add(rock);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.62, 6), new THREE.MeshStandardMaterial({ color: 0x3b7a36 }));
      stem.position.y = 0.72;
      eg.add(stem);
      const petMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xe2e8f0, emissiveIntensity: 0.7, roughness: 0.4 });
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
      // Stèle ancienne moussue + petite lanterne veillant au pied + fleurs bleues
      addBox(eg, 1.05, 0.22, 0.65, matStone, 0, 0.11, 0);
      addBox(eg, 0.78, 1.28, 0.22, matStone, 0, 0.84, 0);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.22, 14, 1, false, 0, Math.PI), matStone);
      cap.rotation.x = Math.PI / 2;
      cap.rotation.z = Math.PI / 2;
      cap.position.set(0, 1.48, 0);
      eg.add(cap);
      // Petite lanterne à côté
      addBox(eg, 0.18, 0.26, 0.18, matLantern, 0.52, 0.32, 0.26, false);
      const flMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x3b82f6, emissiveIntensity: 0.45 });
      [-0.3, -0.1, 0.15].forEach((fx) => {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 7), flMat);
        fl.position.set(fx, 0.26, 0.36);
        eg.add(fl);
      });
    } else if (egg.id === 'cristal') {
      // Cœur de cristal améthyste/cyan géant dans le tunnel
      const matC = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0xa855f7,
        emissiveIntensity: 2.2,
        roughness: 0.12
      });
      [
        [0, 0.85, 0, 0.26, 1.65, 0, 0],
        [-0.32, 0.58, 0.15, 0.18, 1.15, 0.28, 0.2],
        [0.28, 0.62, -0.14, 0.20, 1.25, -0.32, -0.15]
      ].forEach(([cx, cy, cz, r, h, rz, rx]) => {
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), matC);
        m.position.set(cx, cy, cz);
        m.scale.set(1, h / r * 0.45, 1);
        m.rotation.set(rx, 0.5, rz);
        eg.add(m);
      });
      animatedItems.push({ type: 'bob', mesh: eg, baseY: ey, amp: 0.05, spd: 2.2 });
    } else if (egg.id === 'barque') {
      // Barque en bois amarrée au ponton + lanterne papier & bouteille à la mer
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
      // Grand Cairn équilibré de 7 pierres couronné d'un galet doré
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
      // Mélèze solitaire doré penché par le vent au Col
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.8, 8), matBeam);
      trunk.position.set(0, 1.35, 0);
      trunk.rotation.z = -0.18;
      trunk.castShadow = true;
      eg.add(trunk);
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.8 });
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
      // Sablier en laiton sur piédestal au sommet du Pic du D+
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
      // Phare-lanterne en fer forgé sur l'Aiguille des Crêtes
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.4, 8), matStone);
      pil.position.y = 0.7;
      eg.add(pil);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 8), matLantern);
      cage.position.y = 1.68;
      eg.add(cage);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.32, 8), matIron);
      roof.position.y = 2.12;
      eg.add(roof);
      const lpt = new THREE.PointLight(0xffbe55, 2.6, 22, 1.4);
      lpt.position.y = 1.72;
      eg.add(lpt);
    } else if (egg.id === 'carnet') {
      // Carnet ouvert sur une pierre plate sous le Grand Pont Suspendu
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.64, 0.45, 7), matStone);
      st.position.y = 0.22;
      eg.add(st);
      const cover = addBox(eg, 0.56, 0.04, 0.38, matBeam, 0, 0.47, 0, false);
      cover.rotation.y = 0.3;
      const page = addBox(eg, 0.50, 0.045, 0.33, new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.45 }), 0, 0.49, 0, false);
      page.rotation.y = 0.3;
    } else if (egg.id === 'sanctuaire') {
      // Cercle de 5 menhirs + anneau céleste en lévitation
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

    // Halo doré discret au-dessus de chaque Easter Egg (devient émeraude doux une fois trouvé)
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

    // Hitbox généreuse & confortable sur PC comme sur mobile
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.05;
    eg.add(hit);
    regInteract(hit, {
      interactType: 'easter_egg',
      eggId: egg.id,
      label: `${egg.icon} Observer « ${egg.title} » [Clic / F]`
    });
  }

  EASTER_EGGS.forEach(buildEasterEggMesh);

  // -------------------------------------------------------------------------
  // 8. GESTION DES DÉCOUVERTES, CARNET & MODAL DE CITATION
  // -------------------------------------------------------------------------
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
      const found = discovered.has(egg.id);
      if (found) {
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
