// =========================================================
// TEST DE QI — MATRICES VISUELLES MENSA (SVG) + GOOGLE SHEET
// =========================================================

// Colle ici l'URL CSV publiée de ton onglet "TEST QI" (Fichier > Partager > Publier sur le web > TEST QI > CSV)
// Même vide, la cartouche tourne déjà avec les épreuves visuelles infinies + une banque texte de secours !
const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT4LWHM3O6ZfApnqkWHXrUUUo1po4Ex-tN4pBRuh78ii8zl7pcvUiaNooxLeqPJ_V0uGE-QAER22PuY/pub?gid=254097727&single=true&output=csv";

const DIFF_WEIGHT = { Facile: 1.0, Moyen: 1.5, Difficile: 2.2, "Génie": 3.0 };
const DIFF_COLOR  = { Facile: "#22c55e", Moyen: "#facc15", Difficile: "#f97316", "Génie": "#c084fc" };

const FALLBACK_TEXT_QUESTIONS = [
  { diff: "Facile", cat: "Suites numériques", q: "Complète la suite : 2, 4, 8, 16, 32, ?", choices: ["48", "60", "64", "72"], answer: "64", exp: "Chaque nombre est multiplié par 2." },
  { diff: "Facile", cat: "Suites numériques", q: "Complète la suite : 1, 4, 9, 16, 25, ?", choices: ["30", "34", "36", "42"], answer: "36", exp: "Suite des carrés parfaits (6² = 36)." },
  { diff: "Facile", cat: "Lettres & Codes", q: "Quelle lettre continue la suite : A, C, E, G, I, ?", choices: ["J", "K", "L", "M"], answer: "K", exp: "On saute une lettre à chaque étape (+2)." },
  { diff: "Facile", cat: "Lettres & Codes", q: "Quelle lettre continue la suite : B, D, G, K, P, ?", choices: ["T", "U", "V", "W"], answer: "V", exp: "Écarts croissants : +2, +3, +4, +5, +6 (P=16 → V=22)." },
  { diff: "Facile", cat: "Logique verbale", q: "Trouve l'intrus : Carré, Triangle, Sphère, Rectangle", choices: ["Carré", "Triangle", "Sphère", "Rectangle"], answer: "Sphère", exp: "La sphère est un volume 3D, les autres sont des figures planes 2D." },
  { diff: "Moyen", cat: "Suites numériques", q: "Complète la suite : 1, 1, 2, 3, 5, 8, 13, ?", choices: ["18", "20", "21", "23"], answer: "21", exp: "Suite de Fibonacci : 8 + 13 = 21." },
  { diff: "Moyen", cat: "Suites numériques", q: "Complète la suite : 2, 5, 10, 17, 26, ?", choices: ["35", "37", "39", "41"], answer: "37", exp: "Écarts impairs croissants : +3, +5, +7, +9, +11." },
  { diff: "Moyen", cat: "Suites numériques", q: "Complète la suite : 1, 8, 27, 64, 125, ?", choices: ["196", "216", "225", "256"], answer: "216", exp: "Suite des cubes parfaits (6³ = 216)." },
  { diff: "Moyen", cat: "Lettres & Codes", q: "Quelle lettre continue : J, F, M, A, M, J, J, ?", choices: ["A", "S", "O", "N"], answer: "A", exp: "Initiales des mois de l'année (Août)." },
  { diff: "Moyen", cat: "Lettres & Codes", q: "Quelle paire continue : AZ, BY, CX, DW, ?", choices: ["EU", "EV", "FU", "FV"], answer: "EV", exp: "La 1re lettre avance (+1), la 2e recule (-1)." },
  { diff: "Moyen", cat: "Déduction", q: "5 machines fabriquent 5 objets en 5 minutes. Combien de temps mettent 100 machines pour fabriquer 100 objets ?", choices: ["1 min", "5 min", "20 min", "100 min"], answer: "5 min", exp: "Chaque machine met 5 minutes pour faire 1 objet, peu importe leur nombre." },
  { diff: "Difficile", cat: "Suites numériques", q: "Complète la suite : 1, 2, 6, 24, 120, ?", choices: ["480", "600", "720", "840"], answer: "720", exp: "Factorielles : ×2, ×3, ×4, ×5, ×6." },
  { diff: "Difficile", cat: "Suites numériques", q: "Complète la suite : 2, 12, 36, 80, 150, ?", choices: ["240", "252", "264", "280"], answer: "252", exp: "Formule n² + n³ : pour n = 6, 36 + 216 = 252." },
  { diff: "Difficile", cat: "Lettres & Codes", q: "Quelle lettre continue : M, V, T, M, J, S, U, ?", choices: ["N", "P", "O", "L"], answer: "N", exp: "Initiales des planètes du Système solaire (Neptune)." },
  { diff: "Difficile", cat: "Lettres & Codes", q: "Si CHAT = 3-8-1-20, quel est le code de CHIEN ?", choices: ["3-8-9-5-14", "3-8-9-5-13", "3-7-9-5-14", "3-8-10-5-14"], answer: "3-8-9-5-14", exp: "Rang alphabétique de chaque lettre (C=3, H=8, I=9, E=5, N=14)." },
  { diff: "Difficile", cat: "Logique", q: "Un nénuphar double de taille chaque jour et couvre l'étang en 48 jours. Quel jour en couvrait-il la moitié ?", choices: ["Jour 24", "Jour 46", "Jour 47", "Jour 36"], answer: "Jour 47", exp: "S'il double chaque jour, il était à la moitié la veille du jour 48." },
  { diff: "Génie", cat: "Suites numériques", q: "Complète la suite : 1, 3, 7, 15, 31, 63, 127, ?", choices: ["253", "254", "255", "256"], answer: "255", exp: "Puissances de 2 moins 1 : 2⁸ − 1 = 255." },
  { diff: "Génie", cat: "Suites numériques", q: "Complète la suite : 4, 6, 12, 14, 28, 30, ?", choices: ["32", "56", "60", "62"], answer: "60", exp: "Alternance +2 puis ×2 : 30 × 2 = 60." },
  { diff: "Génie", cat: "Suites numériques", q: "Complète la suite : 1, 4, 10, 22, 46, ?", choices: ["88", "92", "94", "96"], answer: "94", exp: "Règle ×2 + 2 : 46 × 2 + 2 = 94." },
  { diff: "Génie", cat: "Logique", q: "Dans une course, tu doubles le 2ᵉ juste avant la ligne. À quelle place finis-tu ?", choices: ["1er", "2e", "3e", "Ex-aequo"], answer: "2e", exp: "Tu prends la place du 2ᵉ — le 1er est toujours devant toi." }
];

// --- UTILITAIRES ---
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function normalizeDiff(raw) {
  const s = String(raw || "").toLowerCase();
  if (s.includes("gén") || s.includes("gen") || s.includes("exp")) return "Génie";
  if (s.includes("diff")) return "Difficile";
  if (s.includes("moy")) return "Moyen";
  return "Facile";
}

function getIqRank(iq) {
  if (iq >= 145) return { title: "🌌 Cerveau Galactique", sub: "Einstein vient de quitter le vocal.", color: "#c084fc" };
  if (iq >= 130) return { title: "🧠 Haut Potentiel (Mensa)", sub: "Top 2 % théorique — respect absolu.", color: "#00d4ff" };
  if (iq >= 115) return { title: "⚡ Esprit Affûté", sub: "Solide patron de la logique.", color: "#22c55e" };
  if (iq >= 100) return { title: "🙂 Homo Sapiens Fonctionnel", sub: "Dans la bonne moyenne, tout va bien.", color: "#facc15" };
  if (iq >= 88)  return { title: "🦆 Moyenne Basse", sub: "Un café et deux heures de sommeil s'imposent.", color: "#fb923c" };
  if (iq >= 76)  return { title: "🥔 Deux Neurones en Coloc", sub: "Ils se battent pour la troisième place.", color: "#f97316" };
  return { title: "🦪 Huître de Compétition", sub: "Aérodynamique sur le plan cérébral.", color: "#ef4444" };
}

function computeIQ(earnedW, totalW, speedBonusSum, correctCount) {
  if (!totalW || totalW <= 0) return 100;
  const ratio = Math.max(0, Math.min(1, earnedW / totalW));
  const avgSpeed = correctCount > 0 ? (speedBonusSum / correctCount) : 0;
  const raw = Math.round(68 + ratio * 79 + avgSpeed * 8 * ratio);
  return Math.max(65, Math.min(160, raw));
}

function parseCSV(text) {
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") { row.push(cell.trim()); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && next === "\n") i++;
        row.push(cell.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = []; cell = "";
      } else cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }

  // Colonnes attendues : A Difficulté | B Catégorie | C Question | D-G Choix A-D | H Bonne Réponse | I Explication | J Image (optionnel)
  return rows.slice(1).map((r) => {
    const q = (r[2] || "").trim();
    const choices = [r[3], r[4], r[5], r[6]].map((c) => (c || "").trim()).filter(Boolean);
    let ans = (r[7] || "").trim();
    if (/^[A-D]$/i.test(ans) && choices.length >= 4) {
      ans = choices[ans.toUpperCase().charCodeAt(0) - 65] || ans;
    }
    const img = (r[9] || "").trim();
    return {
      diff: normalizeDiff(r[0]),
      cat: (r[1] || "Logique").trim(),
      q,
      choices,
      answer: ans,
      exp: (r[8] || "").trim(),
      img: /^https?:\/\//i.test(img) ? img : ""
    };
  }).filter((item) => item.q && item.choices.length >= 2 && item.answer);
}

// =========================================================
// GÉNÉRATEUR D'ÉPREUVES VISUELLES MENSA (SVG PROCÉDURAL)
// =========================================================
const SVG_COLORS = ["#00d4ff", "#ffb703", "#ff006e", "#22c55e", "#c084fc"];
const SVG_SHAPES = ["circle", "square", "triangle", "diamond", "hex"];
const SVG_FILLS  = ["solid", "outline", "dot"];
const ROT_SHAPES = ["arrow", "wedge", "lshape", "needle"];

const PIP_LAYOUTS = {
  0: [],
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
  7: [[26, 22], [74, 22], [26, 50], [50, 50], [74, 50], [26, 78], [74, 78]],
  8: [[24, 24], [50, 24], [76, 24], [24, 50], [76, 50], [24, 76], [50, 76], [76, 76]],
  9: [[24, 24], [50, 24], [76, 24], [24, 50], [50, 50], [76, 50], [24, 76], [50, 76], [76, 76]]
};

function renderGlyphSVG(spec) {
  if (!spec) return `<svg viewBox="0 0 100 100"><text x="50" y="64" text-anchor="middle" fill="#ffb703" font-size="44" font-weight="900">?</text></svg>`;

  if (spec.k === "dom") {
    const drawHalf = (val, yOff, col) => {
      const pts = PIP_LAYOUTS[Math.max(0, Math.min(6, val))] || [];
      return pts.map(([px, py]) =>
        `<circle cx="${px}" cy="${yOff + py * 0.45}" r="6.2" fill="${col}" />`
      ).join("");
    };
    return `
      <svg viewBox="0 0 100 100" class="qi-svg-cell">
        <rect x="14" y="6" width="72" height="88" rx="10" fill="#0f172a" stroke="#64748b" stroke-width="3"/>
        <line x1="20" y1="50" x2="80" y2="50" stroke="#475569" stroke-width="2.5"/>
        ${drawHalf(spec.t, 6, "#00d4ff")}
        ${drawHalf(spec.b, 50, "#ffb703")}
      </svg>
    `;
  }

  if (spec.k === "dots") {
    const pts = PIP_LAYOUTS[Math.max(0, Math.min(9, spec.n))] || [];
    const col = spec.c || "#00d4ff";
    return `
      <svg viewBox="0 0 100 100" class="qi-svg-cell">
        ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.5" fill="${col}" stroke="#090b14" stroke-width="2"/>`).join("")}
      </svg>
    `;
  }

  if (spec.k === "rot") {
    const col = spec.c || "#00d4ff";
    const ang = spec.a || 0;
    let body = "";
    if (spec.s === "arrow") {
      body = `<polygon points="50,14 74,44 60,44 60,84 40,84 40,44 26,44" fill="${col}" stroke="#f8fafc" stroke-width="2.5"/>`;
    } else if (spec.s === "wedge") {
      body = `<circle cx="50" cy="50" r="32" fill="none" stroke="#334155" stroke-width="3"/><path d="M50,50 L50,18 A32,32 0 0,1 82,50 Z" fill="${col}" stroke="#f8fafc" stroke-width="2"/>`;
    } else if (spec.s === "lshape") {
      body = `<path d="M34,18 H52 V64 H78 V82 H34 Z" fill="${col}" stroke="#f8fafc" stroke-width="2.5"/><circle cx="43" cy="28" r="5" fill="#090b14"/>`;
    } else {
      body = `<circle cx="50" cy="50" r="34" fill="none" stroke="#475569" stroke-width="3"/><line x1="50" y1="50" x2="50" y2="20" stroke="${col}" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="50" r="6" fill="#f8fafc"/><circle cx="50" cy="20" r="5" fill="#ffb703"/>`;
    }
    return `
      <svg viewBox="0 0 100 100" class="qi-svg-cell">
        <g transform="rotate(${ang} 50 50)">${body}</g>
      </svg>
    `;
  }

  // Forme géométrique (latin / suite)
  const col = spec.c || "#00d4ff";
  const fillCol = spec.f === "outline" ? "none" : (spec.f === "dot" ? `${col}33` : col);
  const sw = spec.f === "outline" ? 6 : 3.5;
  const ang = spec.a || 0;
  let shapeEl = "";

  if (spec.s === "circle") shapeEl = `<circle cx="50" cy="50" r="30" fill="${fillCol}" stroke="${col}" stroke-width="${sw}"/>`;
  else if (spec.s === "square") shapeEl = `<rect x="22" y="22" width="56" height="56" rx="5" fill="${fillCol}" stroke="${col}" stroke-width="${sw}"/>`;
  else if (spec.s === "triangle") shapeEl = `<polygon points="50,16 84,78 16,78" fill="${fillCol}" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  else if (spec.s === "diamond") shapeEl = `<polygon points="50,14 84,50 50,86 16,50" fill="${fillCol}" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  else shapeEl = `<polygon points="50,14 81,32 81,68 50,86 19,68 19,32" fill="${fillCol}" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round"/>`;

  const dotEl = spec.f === "dot" ? `<circle cx="50" cy="52" r="9" fill="${col}"/>` : "";
  const extraDots = spec.n > 1
    ? `<text x="50" y="57" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="900">${spec.n}</text>`
    : "";

  return `
    <svg viewBox="0 0 100 100" class="qi-svg-cell">
      <g transform="rotate(${ang} 50 50)">${shapeEl}${dotEl}</g>
      ${extraDots}
    </svg>
  `;
}

function buildUniqueChoices(answerSpec, makeDistractor) {
  const keyOf = (s) => JSON.stringify(s);
  const used = new Set([keyOf(answerSpec)]);
  const list = [answerSpec];
  let guard = 0;
  while (list.length < 4 && guard < 60) {
    guard++;
    const cand = makeDistractor(guard);
    const k = keyOf(cand);
    if (!used.has(k)) { used.add(k); list.push(cand); }
  }
  const shuffled = shuffle(list);
  return {
    choiceSpecs: shuffled,
    answerIdx: shuffled.findIndex((s) => keyOf(s) === keyOf(answerSpec))
  };
}

function genMatrixLatin(diff) {
  const shapes = shuffle(SVG_SHAPES).slice(0, 3);
  const colors = shuffle(SVG_COLORS).slice(0, 3);
  const fills = shuffle(SVG_FILLS);
  const revC = Math.random() < 0.5 ? 1 : 2;
  const revF = revC === 1 ? 2 : 1;

  const cellAt = (r, c) => ({
    k: "geo",
    s: shapes[(r + c) % 3],
    c: diff === "Facile" ? colors[0] : colors[(r * revC + c) % 3],
    f: (diff === "Difficile" || diff === "Génie") ? fills[(r * revF + c) % 3] : "solid",
    a: 0
  });

  const cells = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) continue;
      cells.push(cellAt(r, c));
    }
  }
  const ans = cellAt(2, 2);
  const { choiceSpecs, answerIdx } = buildUniqueChoices(ans, (i) => ({
    k: "geo",
    s: shapes[(i + Math.floor(Math.random() * 3)) % 3],
    c: diff === "Facile" ? colors[0] : colors[(i + Math.floor(Math.random() * 3)) % 3],
    f: (diff === "Difficile" || diff === "Génie") ? fills[(i + Math.floor(Math.random() * 3)) % 3] : "solid",
    a: 0
  }));

  const ruleText = diff === "Facile"
    ? "Chaque ligne et chaque colonne contient exactement une fois chacune des 3 formes."
    : (diff === "Moyen"
        ? "Sur chaque ligne, chaque forme et chaque couleur n'apparaissent qu'une seule fois."
        : "Triple règle de Raven : chaque forme, chaque couleur et chaque remplissage n'apparaissent qu'une fois par ligne.");

  return {
    kind: "visual",
    vLayout: "matrix",
    diff,
    cat: "Matrices de Raven",
    q: "Quelle figure complète logiquement la matrice 3×3 ?",
    cells,
    choiceSpecs,
    answerIdx,
    exp: ruleText
  };
}

function genMatrixRotation(diff) {
  const shape = ROT_SHAPES[Math.floor(Math.random() * ROT_SHAPES.length)];
  const colors = shuffle(SVG_COLORS).slice(0, 3);
  const stepC = (diff === "Génie" || diff === "Difficile") ? (Math.random() < 0.5 ? 45 : 135) : 90;
  const stepR = diff === "Facile" ? 0 : (Math.random() < 0.5 ? 90 : -90);
  const a0 = Math.floor(Math.random() * 4) * 90;

  const cellAt = (r, c) => ({
    k: "rot",
    s: shape,
    c: diff === "Génie" ? colors[(r + c) % 3] : colors[r % colors.length],
    a: ((a0 + c * stepC + r * stepR) % 360 + 360) % 360
  });

  const cells = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) continue;
      cells.push(cellAt(r, c));
    }
  }
  const ans = cellAt(2, 2);
  const offsets = [90, 180, 270, 45, 135, 225];
  const { choiceSpecs, answerIdx } = buildUniqueChoices(ans, (i) => ({
    k: "rot",
    s: shape,
    c: (diff === "Génie" && i % 2 === 0) ? colors[(i + 1) % 3] : ans.c,
    a: (ans.a + offsets[i % offsets.length]) % 360
  }));

  return {
    kind: "visual",
    vLayout: "matrix",
    diff,
    cat: "Rotation Spatiale",
    q: "Observe les rotations et trouve la figure manquante :",
    cells,
    choiceSpecs,
    answerIdx,
    exp: `Sur chaque ligne la figure pivote de +${stepC}° vers la droite${stepR !== 0 ? `, et de ${stepR > 0 ? "+" : ""}${stepR}° en descendant` : ""}.`
  };
}

function genMatrixDots(diff) {
  const col = SVG_COLORS[Math.floor(Math.random() * SVG_COLORS.length)];
  const isDiffRule = diff === "Difficile" || diff === "Génie";
  const rows = [];
  for (let r = 0; r < 3; r++) {
    if (!isDiffRule) {
      const a = 1 + Math.floor(Math.random() * 4);
      const b = 1 + Math.floor(Math.random() * (9 - a));
      rows.push([a, b, a + b]);
    } else {
      const c = 1 + Math.floor(Math.random() * 4);
      const b = 1 + Math.floor(Math.random() * 4);
      rows.push([b + c, b, c]);
    }
  }
  const cells = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) continue;
      cells.push({ k: "dots", n: rows[r][c], c: col });
    }
  }
  const ansN = rows[2][2];
  const ans = { k: "dots", n: ansN, c: col };
  const deltas = [1, -1, 2, -2, 3, -3];
  const { choiceSpecs, answerIdx } = buildUniqueChoices(ans, (i) => {
    const n = Math.max(1, Math.min(9, ansN + deltas[(i - 1) % deltas.length]));
    return { k: "dots", n, c: col };
  });

  return {
    kind: "visual",
    vLayout: "matrix",
    diff,
    cat: "Logique Quantitative",
    q: "Combien de points doivent figurer dans la dernière case ?",
    cells,
    choiceSpecs,
    answerIdx,
    exp: !isDiffRule
      ? `Sur chaque ligne, la 3ᵉ case est la somme des 2 premières (${rows[2][0]} + ${rows[2][1]} = ${ansN}).`
      : `Sur chaque ligne, la 3ᵉ case est la différence des 2 premières (${rows[2][0]} − ${rows[2][1]} = ${ansN}).`
  };
}

function genDominoSequence(diff) {
  const isHard = diff === "Difficile" || diff === "Génie";
  let seq = [];
  let exp = "";

  if (!isHard) {
    const dt = Math.random() < 0.5 ? 1 : -1;
    const db = -dt;
    const t0 = dt > 0 ? Math.floor(Math.random() * 3) : (4 + Math.floor(Math.random() * 3));
    const b0 = db > 0 ? Math.floor(Math.random() * 3) : (4 + Math.floor(Math.random() * 3));
    for (let i = 0; i < 5; i++) seq.push({ k: "dom", t: t0 + i * dt, b: b0 + i * db });
    exp = `En haut : ${dt > 0 ? "+1" : "−1"} à chaque domino (${seq[4].t}). En bas : ${db > 0 ? "+1" : "−1"} (${seq[4].b}).`;
  } else {
    const t0 = Math.floor(Math.random() * 2) + 1;
    const b0 = 4 + Math.floor(Math.random() * 2);
    // Alternance +2 / -1 en haut, -2 / +1 en bas
    let ct = t0, cb = b0;
    seq.push({ k: "dom", t: ct, b: cb });
    for (let i = 1; i < 5; i++) {
      ct += (i % 2 === 1 ? 2 : -1);
      cb += (i % 2 === 1 ? -2 : 1);
      seq.push({ k: "dom", t: ct, b: cb });
    }
    exp = `Haut : alternance +2 puis −1 (→ ${seq[4].t}). Bas : alternance −2 puis +1 (→ ${seq[4].b}).`;
  }

  const ans = seq[4];
  const { choiceSpecs, answerIdx } = buildUniqueChoices(ans, (i) => ({
    k: "dom",
    t: Math.max(0, Math.min(6, ans.t + (i % 3 === 1 ? 1 : (i % 3 === 2 ? -1 : 0)))),
    b: Math.max(0, Math.min(6, ans.b + (i % 2 === 0 ? 1 : -1)))
  }));

  return {
    kind: "visual",
    vLayout: "seq",
    diff,
    cat: "Dominos Logiques",
    q: "Quel domino complète logiquement cette suite ?",
    cells: seq.slice(0, 4),
    choiceSpecs,
    answerIdx,
    exp
  };
}

function generateVisualQuestion(diff) {
  const roll = Math.random();
  if (roll < 0.34) return genMatrixLatin(diff);
  if (roll < 0.62) return genMatrixRotation(diff);
  if (roll < 0.82) return genMatrixDots(diff);
  return genDominoSequence(diff);
}

// --- BRUITAGES SUBTILS ---
function createQiAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const beep = (f, dur = 0.12, type = "sine", vol = 0.18, delay = 0) => {
    const a = ensure(); if (!a) return;
    const now = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  return {
    click: () => beep(520, 0.06, "triangle", 0.14),
    ok: () => { beep(587, 0.1, "triangle", 0.18, 0); beep(880, 0.16, "triangle", 0.18, 0.08); },
    ko: () => { beep(240, 0.12, "sawtooth", 0.14, 0); beep(180, 0.2, "sawtooth", 0.14, 0.1); },
    fanfare: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.24, "triangle", 0.18, i * 0.08))
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createQiAudio();

  let textPool = [...FALLBACK_TEXT_QUESTIONS];
  let sheetStatus = SHEET_CSV_URL
    ? "Chargement du Google Sheet TEST QI..."
    : "⚡ Mode Autonome (Matrices SVG infinies + banque intégrée — colle l'URL CSV dans testqi.js pour tes 172 questions Sheet)";

  let cfgCount = 12;
  let cfgTimeSec = 25;
  let cfgMix = "mixed"; // "mixed" | "visual" | "sheet"

  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let lastAutoKey = null;
  let publishedMatchId = null;
  let revealedSoundKey = null;
  let autoTimer = null;

  function avatarMarkup(avatar, color, size = 30) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(avatar) : "";
    if (!src) return `<span style="width:${size}px;height:${size}px;border-radius:50%;background:${color};display:inline-block;flex-shrink:0;"></span>`;
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${color};object-fit:cover;background:#090b14;flex-shrink:0;" />`;
  }

  container.innerHTML = `
    <style>
      #qi-root { display: flex; flex-direction: column; gap: 16px; }
      .qi-box { display: flex; flex-direction: column; gap: 14px; }
      .qi-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      .qi-status {
        font-size: 0.78rem; padding: 7px 12px; border-radius: 10px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
        display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
        color: #cbd5e1;
      }

      .qi-opt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
      .qi-opt-card {
        background: rgba(8, 11, 22, 0.92); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px;
      }
      .qi-chip {
        padding: 6px 11px; border-radius: 9px; font-size: 0.8rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .qi-chip.active {
        background: rgba(0, 212, 255, 0.2); border-color: #00d4ff; color: #ffffff;
        box-shadow: 0 0 12px rgba(0, 212, 255, 0.25);
      }

      /* BARRE DE PROGRESSION & CHRONO */
      .qi-head-bar {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
      }
      .qi-diff-badge {
        font-size: 0.74rem; font-weight: 900; padding: 3px 10px; border-radius: 99px;
        border: 1.5px solid var(--dc); color: var(--dc); background: rgba(0,0,0,0.4);
        text-transform: uppercase; letter-spacing: 0.5px;
      }
      .qi-timer-wrap { width: 100%; height: 9px; background: rgba(255,255,255,0.12); border-radius: 99px; overflow: hidden; }
      .qi-timer-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #22c55e, #00d4ff); transition: width 0.1s linear; }
      .qi-timer-fill.low { background: linear-gradient(90deg, #ef4444, #f97316); }

      /* ZONE QUESTION */
      .qi-question-title {
        font-size: 1.2rem; font-weight: 900; text-align: center; color: #f8fafc; line-height: 1.35;
      }
      .qi-photo {
        max-width: 100%; max-height: 260px; object-fit: contain; border-radius: 12px;
        border: 1.5px solid rgba(255,255,255,0.2); margin: 0 auto; display: block; background: #090b14;
      }

      /* MATRICE 3x3 & SUITE SVG */
      .qi-matrix-grid {
        display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;
        width: 100%; max-width: 310px; margin: 0 auto;
        padding: 10px; border-radius: 14px;
        background: rgba(6, 9, 20, 0.95); border: 1.5px solid rgba(0, 212, 255, 0.35);
      }
      .qi-seq-strip {
        display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px;
        width: 100%; max-width: 480px; margin: 0 auto;
        padding: 10px; border-radius: 14px;
        background: rgba(6, 9, 20, 0.95); border: 1.5px solid rgba(0, 212, 255, 0.35);
      }
      .qi-cell {
        aspect-ratio: 1 / 1; border-radius: 10px; padding: 5px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
        display: flex; align-items: center; justify-content: center;
      }
      .qi-cell.qmark {
        border: 2px dashed #ffb703; background: rgba(255, 183, 3, 0.1);
      }
      .qi-svg-cell { width: 100%; height: 100%; display: block; }

      /* CHOIX QCM (TEXTE OU VISUEL) */
      .qi-choices-grid {
        display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;
        max-width: 560px; width: 100%; margin: 0 auto;
      }
      .qi-choice-btn {
        padding: 13px 14px; border-radius: 13px;
        background: rgba(12, 16, 30, 0.94); border: 2px solid rgba(255,255,255,0.16);
        color: #f8fafc; font-weight: 800; font-size: 0.98rem;
        display: flex; align-items: center; justify-content: center; gap: 10px;
        cursor: pointer; transition: 0.14s; position: relative;
      }
      .qi-choice-btn:hover:not(:disabled) { border-color: #00d4ff; transform: translateY(-2px); }
      .qi-choice-btn.picked { border-color: #00d4ff; background: rgba(0, 212, 255, 0.18); box-shadow: 0 0 16px rgba(0, 212, 255, 0.3); }
      .qi-choice-btn.correct { border-color: #22c55e; background: rgba(34, 197, 94, 0.24); box-shadow: 0 0 18px rgba(34, 197, 94, 0.35); }
      .qi-choice-btn.wrong { border-color: #ef4444; background: rgba(239, 68, 68, 0.22); opacity: 0.78; }
      .qi-choice-btn.visual-btn { padding: 10px; flex-direction: column; }
      .qi-choice-btn.visual-btn .qi-svg-cell { width: 76px; height: 76px; }
      .qi-choice-letter {
        position: absolute; top: 6px; left: 8px; font-size: 0.72rem; font-weight: 900;
        color: #94a3b8; background: rgba(255,255,255,0.08); padding: 1px 6px; border-radius: 6px;
      }

      /* STATUT DES JOUEURS EN DIRECT */
      .qi-players-bar { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
      .qi-p-chip {
        display: inline-flex; align-items: center; gap: 7px; padding: 5px 10px; border-radius: 99px;
        background: rgba(255,255,255,0.05); border: 1.5px solid rgba(255,255,255,0.14);
        font-size: 0.8rem; font-weight: 800;
      }
      .qi-p-chip.answered { border-color: #22c55e; background: rgba(34, 197, 94, 0.18); color: #86efac; }
      .qi-p-chip.right    { border-color: #22c55e; background: rgba(34, 197, 94, 0.28); color: #ffffff; }
      .qi-p-chip.miss     { border-color: #ef4444; background: rgba(239, 68, 68, 0.18); color: #fca5a5; }

      .qi-exp-box {
        padding: 12px 14px; border-radius: 12px; text-align: center;
        background: rgba(0, 212, 255, 0.1); border: 1px solid rgba(0, 212, 255, 0.4);
        font-size: 0.9rem; color: #e0f2fe;
      }

      /* PODIUM & HALL OF FAME QI */
      .qi-result-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
        padding: 11px 14px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.9); border: 1.5px solid rgba(255,255,255,0.12);
      }
      .qi-result-row.top1 { border-color: #ffb703; background: rgba(255, 183, 3, 0.12); }
      .qi-iq-pill {
        font-size: 1.25rem; font-weight: 900; padding: 4px 12px; border-radius: 10px;
        background: rgba(0,0,0,0.45); border: 1.5px solid var(--rc); color: var(--rc);
      }
      .qi-hof-box {
        background: rgba(8, 12, 24, 0.88); border: 1px solid rgba(255, 183, 3, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;
      }
      .qi-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        padding: 6px 10px; border-radius: 8px; background: rgba(255,255,255,0.04); font-size: 0.85rem;
      }
    </style>
    <div id="qi-root"></div>
  `;

  const root = container.querySelector("#qi-root");

  async function loadSheet() {
    if (!SHEET_CSV_URL) return;
    sheetStatus = "Chargement de l'onglet TEST QI...";
    render();
    try {
      const sep = SHEET_CSV_URL.includes("?") ? "&" : "?";
      let res = await fetch(`${SHEET_CSV_URL}${sep}t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) res = await fetch(SHEET_CSV_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const parsed = parseCSV(await res.text());
      if (parsed.length < 4) throw new Error("Pas assez de questions valides");
      textPool = parsed;
      sheetStatus = `✅ Sheet TEST QI connecté : ${parsed.length} questions + Matrices SVG infinies`;
    } catch (err) {
      textPool = [...FALLBACK_TEXT_QUESTIONS];
      sheetStatus = `⚠️ Erreur Sheet (${err.message}) — banque intégrée + Matrices SVG utilisées`;
    }
    render();
  }

  // Construit un examen progressif du Facile au Génie
  function buildExamQuestions(count, mix) {
    const plan = [];
    for (let i = 0; i < count; i++) {
      const pct = i / Math.max(1, count - 1);
      if (pct < 0.25) plan.push("Facile");
      else if (pct < 0.60) plan.push("Moyen");
      else if (pct < 0.85) plan.push("Difficile");
      else plan.push("Génie");
    }

    const byDiff = { Facile: [], Moyen: [], Difficile: [], "Génie": [] };
    shuffle(textPool).forEach((q) => {
      if (byDiff[q.diff]) byDiff[q.diff].push(q);
    });
    const usedText = new Set();

    function pickText(diff) {
      const buckets = [diff, "Moyen", "Facile", "Difficile", "Génie"];
      for (const d of buckets) {
        const found = (byDiff[d] || []).find((item) => !usedText.has(item.q));
        if (found) {
          usedText.add(found.q);
          const shuffledChoices = shuffle(found.choices);
          const answerIdx = shuffledChoices.findIndex((c) => c === found.answer);
          return {
            kind: "text",
            diff: found.diff,
            cat: found.cat,
            q: found.q,
            img: found.img || "",
            choices: shuffledChoices,
            answerIdx: answerIdx >= 0 ? answerIdx : 0,
            exp: found.exp || `La bonne réponse était : ${found.answer}.`
          };
        }
      }
      return generateVisualQuestion(diff);
    }

    return plan.map((diff, idx) => {
      const wantVisual = mix === "visual" ? true : (mix === "sheet" ? false : (idx % 2 === 0));
      return wantVisual ? generateVisualQuestion(diff) : pickText(diff);
    });
  }

  async function startExam() {
    if (!ctx.isHost()) return;
    const players = Object.values(ctx.getPlayers());
    if (players.length < 1) return;

    const roster = {};
    players.forEach((p) => {
      roster[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "" };
    });

    const questions = buildExamQuestions(cfgCount, cfgMix);
    const now = serverNow();
    lastAutoKey = null;
    clearTimeout(autoTimer);

    await ctx.setData("", {
      matchId: now,
      phase: "question",
      timeSec: cfgTimeSec,
      mix: cfgMix,
      roster,
      questions,
      qIndex: 0,
      qStartedAt: now,
      qEndsAt: now + cfgTimeSec * 1000,
      answers: null,
      results: null
    });
  }

  async function submitAnswer(choiceIdx) {
    if (!latestState || latestState.phase !== "question") return;
    const qIdx = latestState.qIndex || 0;
    const existing = latestState.answers?.[qIdx]?.[ctx.myId];
    if (existing) return;

    const now = serverNow();
    const totalMs = (latestState.timeSec || 25) * 1000;
    const remMs = Math.max(0, (latestState.qEndsAt || now) - now);
    const speedRatio = Math.max(0, Math.min(1, remMs / Math.max(1000, totalMs)));

    fx.click();
    await ctx.setData(`answers/${qIdx}/${ctx.myId}`, {
      choice: choiceIdx,
      speedRatio: Math.round(speedRatio * 100) / 100,
      ts: now
    });
  }

  async function revealCurrentQuestion() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "question") return;
    clearTimeout(autoTimer);
    await ctx.updateData("", {
      phase: "reveal",
      revealAt: serverNow()
    });
  }

  async function advanceFromReveal() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "reveal") return;
    clearTimeout(autoTimer);

    const questions = latestState.questions || [];
    const nextIdx = (latestState.qIndex || 0) + 1;

    if (nextIdx < questions.length) {
      const now = serverNow();
      await ctx.updateData("", {
        phase: "question",
        qIndex: nextIdx,
        qStartedAt: now,
        qEndsAt: now + (latestState.timeSec || 25) * 1000
      });
      return;
    }

    // Fin de l'examen : calcul du QI officiel de chaque participant
    const roster = latestState.roster || {};
    const answers = latestState.answers || {};
    const totalW = questions.reduce((sum, q) => sum + (DIFF_WEIGHT[q.diff] || 1), 0);

    const results = {};
    Object.values(roster).forEach((p) => {
      let earnedW = 0, correct = 0, speedSum = 0;
      questions.forEach((q, idx) => {
        const a = answers[idx]?.[p.id];
        if (a && a.choice === q.answerIdx) {
          correct++;
          earnedW += DIFF_WEIGHT[q.diff] || 1;
          speedSum += a.speedRatio || 0;
        }
      });
      const iq = computeIQ(earnedW, totalW, speedSum, correct);
      results[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color,
        avatar: p.avatar || "",
        iq,
        correct,
        total: questions.length,
        accuracy: Math.round((correct / Math.max(1, questions.length)) * 100)
      };
    });

    await ctx.updateData("", { phase: "ended", results });
    saveFinalScores(latestState.matchId, results);
  }

  function saveFinalScores(matchId, results) {
    if (!ctx.isHost() || !matchId || publishedMatchId === matchId) return;
    publishedMatchId = matchId;

    const list = Object.values(results || {}).sort((a, b) => b.iq - a.iq);
    if (list.length === 0) return;

    // 1. Enregistre chaque joueur dans le Tableau des QI All-Time (testqi)
    if (ctx.saveRecord) {
      list.forEach((r) => {
        const cleanKey = r.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 24) || r.id;
        const prev = allRecords[cleanKey];
        if (!prev || r.iq >= (prev.iq || 0)) {
          ctx.saveRecord("testqi", cleanKey, {
            name: r.name,
            color: r.color,
            iq: r.iq,
            correct: r.correct,
            total: r.total,
            accuracy: r.accuracy,
            rankTitle: getIqRank(r.iq).title,
            title: `🧠 ${r.name} — ${getIqRank(r.iq).title}`,
            scoreLabel: `${r.iq} QI (${r.accuracy}%)`,
            sortValue: r.iq * 1000 + r.accuracy,
            ts: Date.now()
          });
        }
      });
    }

    // 2. Passerelle vers le Grand Tableau du Hub (scores.js)
    const bestIq = list[0].iq;
    const playersPayload = list.map((r) => ({
      name: r.name,
      color: r.color,
      pts: r.iq,
      best: r.iq,
      wins: r.iq === bestIq ? 1 : 0,
      games: 1
    }));

    ctx.publishScore?.(matchId, playersPayload, {
      title: `🧠 ${list[0].name} (${list[0].iq} QI)`,
      scoreLabel: `${list[0].iq} QI`,
      detail: list.map((r) => `${r.name}: ${r.iq} QI`).join(" • "),
      sortValue: list[0].iq
    });
  }

  // --- RENDU PRINCIPAL ---
  function render() {
    const state = latestState || { phase: "setup" };
    const isHost = ctx.isHost();

    // PHASE 1 : CONFIGURATION + TABLEAU OFFICIEL DES QI
    if (!state.phase || state.phase === "setup") {
      const nbPlayers = Object.keys(ctx.getPlayers()).length;
      const hofList = Object.values(allRecords || {})
        .filter((r) => r && r.iq)
        .sort((a, b) => (b.iq || 0) - (a.iq || 0));

      root.innerHTML = `
        <div class="card qi-box">
          <div class="qi-status">
            <span>${ctx.esc(sheetStatus)}</span>
            ${SHEET_CSV_URL ? `<button type="button" id="qi-reload" class="btn-ghost btn-mini">↻ Recharger Sheet</button>` : ""}
          </div>

          ${isHost ? `
            <h3 style="color:#00d4ff;">🧠 Paramètres du Test de QI (${nbPlayers} candidat${nbPlayers > 1 ? "s" : ""})</h3>

            <div class="qi-opt-grid">
              <div class="qi-opt-card">
                <strong style="font-size:0.86rem;color:#ffb703;">📏 Nombre de questions</strong>
                <div class="qi-row">
                  ${[10, 12, 16, 20].map((n) => `
                    <button type="button" class="qi-chip ${cfgCount === n ? "active" : ""}" data-cnt="${n}">${n} questions</button>
                  `).join("")}
                </div>
              </div>

              <div class="qi-opt-card">
                <strong style="font-size:0.86rem;color:#ffb703;">⏱️ Temps par question</strong>
                <div class="qi-row">
                  ${[{ s: 15, l: "⚡ 15s" }, { s: 25, l: "🧠 25s" }, { s: 45, l: "🧘 45s" }].map((t) => `
                    <button type="button" class="qi-chip ${cfgTimeSec === t.s ? "active" : ""}" data-sec="${t.s}">${t.l}</button>
                  `).join("")}
                </div>
              </div>

              <div class="qi-opt-card">
                <strong style="font-size:0.86rem;color:#ffb703;">🧩 Type d'épreuves</strong>
                <div class="qi-row">
                  <button type="button" class="qi-chip ${cfgMix === "mixed" ? "active" : ""}" data-mix="mixed">Mix Complet</button>
                  <button type="button" class="qi-chip ${cfgMix === "visual" ? "active" : ""}" data-mix="visual">100% Visuel</button>
                  <button type="button" class="qi-chip ${cfgMix === "sheet" ? "active" : ""}" data-mix="sheet">100% Logique</button>
                </div>
              </div>
            </div>

            <button type="button" id="qi-start" class="btn-primary">
              🧠 LANCER LE TEST DE QI (${cfgCount} ÉPREUVES)
            </button>
          ` : `
            <div style="text-align:center;padding:20px 10px;">
              <div style="font-size:2.6rem;margin-bottom:8px;">🧠</div>
              <h3>En attente de l'hôte...</h3>
              <p class="subtitle">Prépare tes neurones, le test de QI officiel du groupe va démarrer.</p>
            </div>
          `}

          <div class="qi-hof-box">
            <strong style="color:#ffb703;font-size:0.94rem;">🏆 Tableau Officiel des QI (Records All-Time)</strong>
            ${hofList.length > 0 ? hofList.slice(0, 12).map((r, i) => {
              const rk = getIqRank(r.iq);
              const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
              return `
                <div class="qi-hof-row">
                  <span>${medal} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong> <small style="color:#94a3b8;">• ${rk.title}</small></span>
                  <strong style="color:${rk.color};font-size:0.98rem;">${r.iq} QI</strong>
                </div>
              `;
            }).join("") : `
              <div style="font-size:0.82rem;color:#94a3b8;">Aucun QI certifié pour l'instant — lance un premier test pour inaugurer le classement !</div>
            `}
          </div>
        </div>
      `;

      root.querySelector("#qi-reload")?.addEventListener("click", loadSheet);
      if (isHost) {
        root.querySelectorAll("[data-cnt]").forEach((b) => b.addEventListener("click", () => { cfgCount = Number(b.dataset.cnt); render(); }));
        root.querySelectorAll("[data-sec]").forEach((b) => b.addEventListener("click", () => { cfgTimeSec = Number(b.dataset.sec); render(); }));
        root.querySelectorAll("[data-mix]").forEach((b) => b.addEventListener("click", () => { cfgMix = b.dataset.mix; render(); }));
        root.querySelector("#qi-start")?.addEventListener("click", startExam);
      }
      return;
    }

    const roster = state.roster || {};
    const rosterList = Object.values(roster);
    const questions = state.questions || [];
    const qIdx = state.qIndex || 0;

    // PHASE 2 & 3 : QUESTION EN COURS OU RÉVÉLATION
    if (state.phase === "question" || state.phase === "reveal") {
      const q = questions[qIdx];
      if (!q) return;

      const isReveal = state.phase === "reveal";
      const qAns = state.answers?.[qIdx] || {};
      const myAns = qAns[ctx.myId] || null;
      const amInRoster = Boolean(roster[ctx.myId]);
      const dc = DIFF_COLOR[q.diff] || "#00d4ff";
      const letters = ["A", "B", "C", "D"];

      // Bruitage au moment du reveal
      const revKey = `${state.matchId}_${qIdx}`;
      if (isReveal && revealedSoundKey !== revKey) {
        revealedSoundKey = revKey;
        if (myAns) {
          if (myAns.choice === q.answerIdx) fx.ok();
          else fx.ko();
        }
      }

      // Rendu visuel (Matrice 3x3, Suite horizontale ou Photo URL)
      let visualHTML = "";
      if (q.kind === "visual") {
        if (q.vLayout === "matrix") {
          visualHTML = `
            <div class="qi-matrix-grid">
              ${q.cells.map((c) => `<div class="qi-cell">${renderGlyphSVG(c)}</div>`).join("")}
              <div class="qi-cell qmark">${renderGlyphSVG(isReveal ? q.choiceSpecs[q.answerIdx] : null)}</div>
            </div>
          `;
        } else {
          visualHTML = `
            <div class="qi-seq-strip">
              ${q.cells.map((c) => `<div class="qi-cell">${renderGlyphSVG(c)}</div>`).join("")}
              <div class="qi-cell qmark">${renderGlyphSVG(isReveal ? q.choiceSpecs[q.answerIdx] : null)}</div>
            </div>
          `;
        }
      } else if (q.img) {
        visualHTML = `<img src="${ctx.esc(q.img)}" alt="Épreuve visuelle" class="qi-photo" />`;
      }

      // Choix A/B/C/D
      const choicesList = q.kind === "visual" ? (q.choiceSpecs || []) : (q.choices || []);
      const choicesHTML = choicesList.map((ch, idx) => {
        const picked = myAns && myAns.choice === idx;
        let cls = `qi-choice-btn ${q.kind === "visual" ? "visual-btn" : ""}`;
        if (isReveal) {
          if (idx === q.answerIdx) cls += " correct";
          else if (picked) cls += " wrong";
        } else if (picked) {
          cls += " picked";
        }
        const inner = q.kind === "visual" ? renderGlyphSVG(ch) : `<span>${ctx.esc(ch)}</span>`;
        return `
          <button type="button" class="${cls}" data-ch="${idx}" ${(!amInRoster || Boolean(myAns) || isReveal) ? "disabled" : ""}>
            <span class="qi-choice-letter">${letters[idx] || idx + 1}</span>
            ${inner}
          </button>
        `;
      }).join("");

      const playersBarHTML = rosterList.map((p) => {
        const a = qAns[p.id];
        let pCls = "qi-p-chip";
        let tag = "⏳";
        if (isReveal) {
          if (a && a.choice === q.answerIdx) { pCls += " right"; tag = "✅"; }
          else { pCls += " miss"; tag = "❌"; }
        } else if (a) {
          pCls += " answered"; tag = "✅";
        }
        return `<span class="${pCls}">${avatarMarkup(p.avatar, p.color, 22)} ${ctx.esc(p.name)} ${tag}</span>`;
      }).join("");

      const remSec = isReveal ? 0 : Math.max(0, Math.ceil(((state.qEndsAt || 0) - serverNow()) / 1000));

      root.innerHTML = `
        <div class="card qi-box">
          <div class="qi-head-bar">
            <div class="qi-row">
              <span class="role-badge">ÉPREUVE ${qIdx + 1} / ${questions.length}</span>
              <span class="qi-diff-badge" style="--dc:${dc};">${ctx.esc(q.diff)}</span>
              <span style="font-size:0.8rem;color:#94a3b8;font-weight:700;">${ctx.esc(q.cat)}</span>
            </div>
            <strong id="qi-sec-txt" style="font-size:1.1rem;color:${remSec <= 6 ? "#ef4444" : "#00d4ff"};">
              ${isReveal ? "CORRECTION" : `⏱️ ${remSec}s`}
            </strong>
          </div>

          <div class="qi-timer-wrap">
            <div id="qi-timer-fill" class="qi-timer-fill ${remSec <= 6 ? "low" : ""}" style="width:${isReveal ? 0 : 100}%;"></div>
          </div>

          <div class="qi-question-title">${ctx.esc(q.q)}</div>
          ${visualHTML}

          <div class="qi-choices-grid">${choicesHTML}</div>

          ${isReveal ? `
            <div class="qi-exp-box">
              <strong>💡 Explication :</strong> ${ctx.esc(q.exp)}
            </div>
          ` : ""}

          <div class="qi-players-bar">${playersBarHTML}</div>

          ${isHost ? `
            <div class="qi-row" style="justify-content:center;">
              ${isReveal
                ? `<button type="button" id="qi-next" class="btn-primary">${qIdx + 1 < questions.length ? "▶ ÉPREUVE SUIVANTE" : "🏆 VOIR LES RÉSULTATS DE QI"}</button>`
                : `<button type="button" id="qi-force-rev" class="btn-ghost btn-mini">⚡ Révéler maintenant</button>`
              }
            </div>
          ` : ""}
        </div>
      `;

      root.querySelectorAll("[data-ch]").forEach((btn) => {
        btn.addEventListener("click", () => submitAnswer(Number(btn.dataset.ch)));
      });
      root.querySelector("#qi-force-rev")?.addEventListener("click", revealCurrentQuestion);
      root.querySelector("#qi-next")?.addEventListener("click", advanceFromReveal);

      // Transitions automatiques côté Hôte
      if (isHost) {
        const connected = ctx.getPlayers();
        const activeIds = rosterList.map((p) => p.id).filter((id) => connected[id]);
        const answeredAll = activeIds.length > 0 && activeIds.every((id) => Boolean(qAns[id]));

        if (!isReveal && answeredAll) {
          const k = `rev_${state.matchId}_${qIdx}`;
          if (lastAutoKey !== k) {
            lastAutoKey = k;
            clearTimeout(autoTimer);
            autoTimer = setTimeout(revealCurrentQuestion, 350);
          }
        } else if (isReveal) {
          const k = `nxt_${state.matchId}_${qIdx}`;
          if (lastAutoKey !== k) {
            lastAutoKey = k;
            clearTimeout(autoTimer);
            autoTimer = setTimeout(advanceFromReveal, 3600);
          }
        }
      }
      return;
    }

    // PHASE 4 : RÉSULTATS OFFICIELS DE QI
    if (state.phase === "ended") {
      const resultsList = Object.values(state.results || {}).sort((a, b) => b.iq - a.iq);
      const myRes = state.results?.[ctx.myId];

      if (revealedSoundKey !== `end_${state.matchId}`) {
        revealedSoundKey = `end_${state.matchId}`;
        fx.fanfare();
      }

      root.innerHTML = `
        <div class="card qi-box" style="text-align:center;">
          <div class="badge" style="margin:0 auto;">DIAGNOSTIC CÉRÉBRAL TERMINÉ</div>
          <h2 style="color:#ffb703;font-size:1.75rem;">🧠 Verdict du Test de QI</h2>

          ${myRes ? (() => {
            const rk = getIqRank(myRes.iq);
            return `
              <div style="padding:18px;border-radius:14px;border:2px solid ${rk.color};background:rgba(10,14,28,0.92);display:flex;flex-direction:column;gap:6px;">
                <div style="font-size:0.8rem;letter-spacing:1.5px;color:#94a3b8;">TON SCORE ESTIMÉ</div>
                <div style="font-size:3rem;font-weight:900;color:${rk.color};line-height:1;">${myRes.iq} QI</div>
                <div style="font-size:1.15rem;font-weight:900;">${rk.title}</div>
                <div style="font-size:0.86rem;color:#cbd5e1;">${rk.sub} (${myRes.correct}/${myRes.total} bonnes réponses — ${myRes.accuracy}%)</div>
              </div>
            `;
          })() : ""}

          <div style="display:flex;flex-direction:column;gap:8px;text-align:left;">
            ${resultsList.map((r, i) => {
              const rk = getIqRank(r.iq);
              const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
              return `
                <div class="qi-result-row ${i === 0 ? "top1" : ""}">
                  <div class="qi-row">
                    <span style="font-size:1.1rem;font-weight:900;">${medal}</span>
                    ${avatarMarkup(r.avatar, r.color, 34)}
                    <div>
                      <div style="font-weight:900;color:${r.color};">${ctx.esc(r.name)}</div>
                      <small style="color:#94a3b8;">${rk.title} • ${r.correct}/${r.total} (${r.accuracy}%)</small>
                    </div>
                  </div>
                  <span class="qi-iq-pill" style="--rc:${rk.color};">${r.iq} QI</span>
                </div>
              `;
            }).join("")}
          </div>

          ${isHost ? `
            <div class="qi-row" style="justify-content:center;margin-top:6px;">
              <button type="button" id="qi-replay" class="btn-primary">🔄 REFAIRE UN TEST DE QI</button>
              <button type="button" id="qi-setup" class="btn-ghost">⚙️ Changer les réglages</button>
            </div>
          ` : `<p class="hint">En attente de l'hôte pour relancer un test...</p>`}
        </div>
      `;

      root.querySelector("#qi-replay")?.addEventListener("click", startExam);
      root.querySelector("#qi-setup")?.addEventListener("click", () => ctx.setData("", { phase: "setup" }));
    }
  }

  // Horloge fluide 100ms (barre + timeout auto côté hôte)
  const tickInterval = setInterval(() => {
    if (!latestState || latestState.phase !== "question") return;
    const totalMs = (latestState.timeSec || 25) * 1000;
    const remMs = Math.max(0, (latestState.qEndsAt || 0) - serverNow());
    const pct = Math.max(0, Math.min(100, (remMs / totalMs) * 100));
    const sec = Math.ceil(remMs / 1000);

    const fill = root.querySelector("#qi-timer-fill");
    const txt = root.querySelector("#qi-sec-txt");
    if (fill) {
      fill.style.width = `${pct}%`;
      fill.classList.toggle("low", sec <= 6);
    }
    if (txt) {
      txt.textContent = `⏱️ ${sec}s`;
      txt.style.color = sec <= 6 ? "#ef4444" : "#00d4ff";
    }

    if (remMs <= 0 && ctx.isHost()) {
      const k = `to_${latestState.matchId}_${latestState.qIndex}`;
      if (lastAutoKey !== k) {
        lastAutoKey = k;
        revealCurrentQuestion();
      }
    }
  }, 100);

  if (ctx.listenRecords) {
    ctx.listenRecords("testqi", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") render();
    });
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") render();
    });
  }

  ctx.listenData("", (data) => {
    latestState = data;
    if (data?.matchId && data.matchId !== currentMatchId) {
      currentMatchId = data.matchId;
      lastAutoKey = null;
      revealedSoundKey = null;
      clearTimeout(autoTimer);
    }
    render();
  });

  activeCleanup = () => {
    clearInterval(tickInterval);
    clearTimeout(autoTimer);
  };

  loadSheet();
  render();
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
