// =========================================================
// GÉOGRAPHIE GAMES — ATLAS 196 PAYS (DRAPEAUX HD, CAPITALES, JETPUNK)
// =========================================================

const GEO_PAYS_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT4LWHM3O6ZfApnqkWHXrUUUo1po4Ex-tN4pBRuh78ii8zl7pcvUiaNooxLeqPJ_V0uGE-QAER22PuY/pub?gid=1777413702&single=true&output=csv";

const DIFF_ORDER = ["Facile", "Moyen", "Difficile", "Expert"];
const CONTINENT_ORDER = ["Europe", "Amériques", "Asie", "Afrique", "Océanie"];

const DIFF_META = {
  Facile:    { icon: "🟢", color: "#22c55e", basePts: 100 },
  Moyen:     { icon: "🟡", color: "#facc15", basePts: 130 },
  Difficile: { icon: "🔴", color: "#f97316", basePts: 165 },
  Expert:    { icon: "💀", color: "#c084fc", basePts: 210 }
};

const GAME_MODES = {
  flags:       { id: "flags",       icon: "🏳️", label: "Drapeaux HD",       desc: "Reconnais le pays à son drapeau" },
  capitals:    { id: "capitals",    icon: "🏛️", label: "Capitales",          desc: "Trouve la capitale du pays affiché" },
  reverse_cap: { id: "reverse_cap", icon: "🧭", label: "Pays par Capitale",  desc: "Retrouve le pays à partir de sa capitale" },
  mix:         { id: "mix",         icon: "🔄", label: "Mix Atlas",          desc: "Mélange drapeaux, capitales & pays" }
};

// Secours minimal si Google Sheets est injoignable
const FALLBACK_COUNTRIES = [
  { iso: "fr", country: "France", countryAliases: [], capital: "Paris", capitalAliases: [], continent: "Europe", diff: "Facile", lat: 46.6, lon: 2.2 },
  { iso: "es", country: "Espagne", countryAliases: [], capital: "Madrid", capitalAliases: [], continent: "Europe", diff: "Facile", lat: 40.4, lon: -3.7 },
  { iso: "it", country: "Italie", countryAliases: [], capital: "Rome", capitalAliases: ["Roma"], continent: "Europe", diff: "Facile", lat: 42.8, lon: 12.8 },
  { iso: "de", country: "Allemagne", countryAliases: [], capital: "Berlin", capitalAliases: [], continent: "Europe", diff: "Facile", lat: 51.2, lon: 10.4 },
  { iso: "gb", country: "Royaume-Uni", countryAliases: ["Angleterre", "Grande-Bretagne", "UK"], capital: "Londres", capitalAliases: ["London"], continent: "Europe", diff: "Facile", lat: 54.0, lon: -2.0 },
  { iso: "jp", country: "Japon", countryAliases: [], capital: "Tokyo", capitalAliases: ["Tokio"], continent: "Asie", diff: "Facile", lat: 36.2, lon: 138.3 },
  { iso: "us", country: "États-Unis", countryAliases: ["Etats-Unis", "USA", "Amerique"], capital: "Washington", capitalAliases: ["Washington DC"], continent: "Amériques", diff: "Facile", lat: 37.1, lon: -95.7 },
  { iso: "br", country: "Brésil", countryAliases: ["Bresil"], capital: "Brasilia", capitalAliases: ["Brasília"], continent: "Amériques", diff: "Facile", lat: -14.2, lon: -51.9 },
  { iso: "ca", country: "Canada", countryAliases: [], capital: "Ottawa", capitalAliases: [], continent: "Amériques", diff: "Facile", lat: 56.1, lon: -106.3 },
  { iso: "eg", country: "Égypte", countryAliases: ["Egypte"], capital: "Le Caire", capitalAliases: ["Caire"], continent: "Afrique", diff: "Facile", lat: 26.8, lon: 30.8 },
  { iso: "ma", country: "Maroc", countryAliases: [], capital: "Rabat", capitalAliases: [], continent: "Afrique", diff: "Facile", lat: 31.8, lon: -7.1 },
  { iso: "au", country: "Australie", countryAliases: [], capital: "Canberra", capitalAliases: [], continent: "Océanie", diff: "Facile", lat: -25.3, lon: 133.8 }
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

function normalizeStr(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’\-_.,!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripArticle(s) {
  return s.replace(/^(le|la|les|l|un|une|des|du|de la|de l|republique de|republique du|iles|ile)\s+/i, "").trim();
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + cost);
      diag = tmp;
    }
  }
  return prev[b.length];
}

function isGeoAnswerMatch(inputRaw, acceptedList, allowTinyTypo = false) {
  const inp = normalizeStr(inputRaw);
  if (!inp || inp.length < 2) return false;
  const inpClean = stripArticle(inp);

  for (const rawTarget of acceptedList || []) {
    const tgt = normalizeStr(rawTarget);
    if (!tgt) continue;
    const tgtClean = stripArticle(tgt);
    if (inp === tgt || inpClean === tgtClean) return true;
    // Tolérance d'une faute de frappe uniquement à la validation Entrée sur les noms longs (>= 7 lettres)
    if (allowTinyTypo && tgtClean.length >= 7 && Math.abs(inpClean.length - tgtClean.length) <= 1) {
      if (levenshtein(inpClean, tgtClean) <= 1) return true;
    }
  }
  return false;
}

function normalizeDiff(raw) {
  const s = normalizeStr(raw);
  if (s.includes("exp")) return "Expert";
  if (s.includes("diff")) return "Difficile";
  if (s.includes("moy")) return "Moyen";
  return "Facile";
}

function splitAliases(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "-") return [];
  return s.split("|").map((x) => x.trim()).filter((x) => x && x !== "-");
}

function flagUrl(iso, width = 320) {
  const code = String(iso || "").trim().toLowerCase();
  return code ? `https://flagcdn.com/w${width}/${code}.png` : "";
}

function parseGeoPaysCSV(text) {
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

  // Colonnes Geo_Pays : A Code ISO | B Pays | C Alias Pays | D Capitale | E Alias Capitale | F Continent | G Difficulté | H Lat | I Lon
  return rows.slice(1).map((r) => ({
    iso: (r[0] || "").trim().toLowerCase(),
    country: (r[1] || "").trim(),
    countryAliases: splitAliases(r[2]),
    capital: (r[3] || "").trim(),
    capitalAliases: splitAliases(r[4]),
    continent: (r[5] || "Monde").trim(),
    diff: normalizeDiff(r[6]),
    lat: parseFloat(String(r[7] || "0").replace(",", ".")) || 0,
    lon: parseFloat(String(r[8] || "0").replace(",", ".")) || 0
  })).filter((c) => c.iso && c.country && c.capital);
}

// --- BRUITAGES WEB AUDIO ---
function createGeoAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const tone = (f, dur = 0.12, type = "triangle", vol = 0.18, delay = 0) => {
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
    click: () => tone(520, 0.06, "triangle", 0.13),
    ok: () => { tone(587, 0.1, "triangle", 0.19, 0); tone(880, 0.18, "triangle", 0.2, 0.08); },
    ko: () => { tone(230, 0.12, "sawtooth", 0.14, 0); tone(165, 0.2, "sawtooth", 0.14, 0.1); },
    fanfare: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, "triangle", 0.18, i * 0.08))
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createGeoAudio();

  let countriesPool = [...FALLBACK_COUNTRIES];
  let sheetStatus = "Chargement de l'atlas Geo_Pays...";

  // Configuration Hôte (Facile + Moyen cochés par défaut pour éviter les pays obscurs)
  let cfgMode = "mix";
  let cfgInput = "qcm"; // "qcm" | "jetpunk"
  let cfgCount = 15;
  let cfgTimeSec = 15;
  let selectedDiffs = new Set(["Facile", "Moyen"]);
  let selectedContinents = new Set([...CONTINENT_ORDER]);

  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let renderedQuestionKey = null;
  let lastAutoKey = null;
  let publishedMatchId = null;
  let revealedSoundKey = null;
  let autoTimer = null;

  function avatarMarkup(avatar, color, size = 28) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(avatar) : "";
    if (!src) return `<span style="width:${size}px;height:${size}px;border-radius:50%;background:${color};display:inline-block;flex-shrink:0;"></span>`;
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${color};object-fit:cover;background:#090b14;flex-shrink:0;" />`;
  }

  function getFilteredCountries() {
    return countriesPool.filter((c) => selectedDiffs.has(c.diff) && selectedContinents.has(c.continent));
  }

  container.innerHTML = `
    <style>
      #geo-root { display: flex; flex-direction: column; gap: 16px; }
      .geo-box { display: flex; flex-direction: column; gap: 14px; }
      .geo-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      .geo-status {
        font-size: 0.78rem; padding: 7px 12px; border-radius: 10px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
        display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
        color: #cbd5e1;
      }

      .geo-mode-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
      .geo-mode-btn {
        padding: 12px; border-radius: 12px; text-align: left;
        background: rgba(10, 14, 26, 0.92); border: 1.5px solid rgba(255,255,255,0.14);
        color: #f8fafc; cursor: pointer; transition: 0.14s;
      }
      .geo-mode-btn.active {
        border-color: #22c55e; background: rgba(34, 197, 94, 0.18);
        box-shadow: 0 0 16px rgba(34, 197, 94, 0.25);
      }
      .geo-mode-btn strong { display: block; font-size: 0.94rem; margin-bottom: 3px; }
      .geo-mode-btn small { color: #94a3b8; font-size: 0.76rem; line-height: 1.25; display: block; }

      .geo-opt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
      .geo-opt-card {
        background: rgba(8, 11, 22, 0.92); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px;
      }
      .geo-chip {
        padding: 6px 11px; border-radius: 9px; font-size: 0.79rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer; transition: 0.12s;
      }
      .geo-chip.active {
        border-color: var(--cc, #00d4ff); color: #ffffff;
        background: color-mix(in srgb, var(--cc, #00d4ff) 22%, rgba(10, 14, 26, 0.92));
        box-shadow: 0 0 12px color-mix(in srgb, var(--cc, #00d4ff) 28%, transparent);
      }

      /* EN-TÊTE & CHRONO */
      .geo-head-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
      .geo-diff-pill {
        font-size: 0.74rem; font-weight: 900; padding: 3px 10px; border-radius: 99px;
        border: 1.5px solid var(--dc); color: var(--dc); background: rgba(0,0,0,0.45);
        text-transform: uppercase;
      }
      .geo-timer-wrap { width: 100%; height: 9px; background: rgba(255,255,255,0.12); border-radius: 99px; overflow: hidden; }
      .geo-timer-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #22c55e, #00d4ff); transition: width 0.1s linear; }
      .geo-timer-fill.low { background: linear-gradient(90deg, #ef4444, #f97316); }

      /* CARTE VISUELLE DRAPEAU / QUESTION */
      .geo-stage-card {
        display: flex; flex-direction: column; align-items: center; gap: 12px;
        padding: 18px 14px; border-radius: 16px; text-align: center;
        background: radial-gradient(circle at top, rgba(0, 212, 255, 0.12), rgba(8, 12, 24, 0.94));
        border: 1.5px solid rgba(255,255,255,0.14);
      }
      .geo-q-label { font-size: 0.86rem; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; }
      .geo-q-main { font-size: 1.9rem; font-weight: 900; color: #f8fafc; line-height: 1.15; }
      .geo-flag-frame {
        padding: 8px; border-radius: 14px; background: rgba(255,255,255,0.06);
        border: 2px solid rgba(255,255,255,0.2); box-shadow: 0 10px 30px rgba(0,0,0,0.48);
      }
      .geo-flag-img {
        display: block; width: 240px; max-width: 72vw; height: 155px; object-fit: cover; border-radius: 8px;
      }
      .geo-flag-mini {
        width: 44px; height: 30px; object-fit: cover; border-radius: 5px;
        border: 1px solid rgba(255,255,255,0.25); vertical-align: middle;
      }

      /* QCM */
      .geo-choices { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; max-width: 600px; width: 100%; margin: 0 auto; }
      @media (max-width: 560px) { .geo-choices { grid-template-columns: 1fr; } }
      .geo-choice-btn {
        padding: 14px 16px; border-radius: 13px; position: relative;
        background: rgba(12, 16, 30, 0.95); border: 2px solid rgba(255,255,255,0.16);
        color: #f8fafc; font-weight: 800; font-size: 1rem; cursor: pointer; transition: 0.13s;
      }
      .geo-choice-btn:hover:not(:disabled) { border-color: #22c55e; transform: translateY(-2px); }
      .geo-choice-btn.picked  { border-color: #00d4ff; background: rgba(0, 212, 255, 0.2); }
      .geo-choice-btn.correct { border-color: #22c55e; background: rgba(34, 197, 94, 0.28); box-shadow: 0 0 18px rgba(34, 197, 94, 0.35); }
      .geo-choice-btn.wrong   { border-color: #ef4444; background: rgba(239, 68, 68, 0.22); opacity: 0.78; }

      /* SAISIE LIBRE FAÇON JETPUNK */
      .geo-jp-form {
        display: flex; gap: 10px; flex-wrap: wrap; max-width: 560px; width: 100%; margin: 0 auto;
        padding: 12px; border-radius: 14px;
        background: rgba(0, 212, 255, 0.08); border: 1.5px solid #00d4ff;
      }
      .geo-jp-form input { flex: 1; min-width: 200px; font-size: 1.08rem; font-weight: 800; }
      .geo-jp-locked {
        max-width: 560px; width: 100%; margin: 0 auto; padding: 12px 16px; border-radius: 12px;
        text-align: center; font-weight: 900; font-size: 1rem;
      }
      .geo-jp-locked.ok { background: rgba(34, 197, 94, 0.2); border: 1.5px solid #22c55e; color: #86efac; }
      .geo-jp-locked.ko { background: rgba(239, 68, 68, 0.18); border: 1.5px solid #ef4444; color: #fca5a5; }
      .geo-jp-shake { animation: geoShake 0.28s; }
      @keyframes geoShake {
        0%,100% { transform: translateX(0); }
        25% { transform: translateX(-6px); }
        75% { transform: translateX(6px); }
      }

      /* RÉVÉLATION & JOUEURS LIVE */
      .geo-reveal-card {
        display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap;
        padding: 12px 16px; border-radius: 12px;
        background: rgba(34, 197, 94, 0.12); border: 1.5px solid #22c55e;
        font-size: 0.96rem;
      }
      .geo-players-bar { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
      .geo-p-chip {
        display: inline-flex; align-items: center; gap: 7px; padding: 5px 10px; border-radius: 99px;
        background: rgba(255,255,255,0.05); border: 1.5px solid rgba(255,255,255,0.14);
        font-size: 0.8rem; font-weight: 800;
      }
      .geo-p-chip.answered { border-color: #00d4ff; background: rgba(0, 212, 255, 0.16); color: #e0f2fe; }
      .geo-p-chip.right    { border-color: #22c55e; background: rgba(34, 197, 94, 0.24); color: #ffffff; }
      .geo-p-chip.miss     { border-color: #ef4444; background: rgba(239, 68, 68, 0.18); color: #fca5a5; }

      /* PODIUM & HALL OF FAME */
      .geo-res-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
        padding: 11px 14px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid rgba(255,255,255,0.12);
      }
      .geo-res-row.top1 { border-color: #ffb703; background: rgba(255, 183, 3, 0.12); }
      .geo-hof-box {
        background: rgba(8, 12, 24, 0.88); border: 1px solid rgba(34, 197, 94, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;
      }
      .geo-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        padding: 6px 10px; border-radius: 8px; background: rgba(255,255,255,0.04); font-size: 0.84rem;
      }
    </style>
    <div id="geo-root"></div>
  `;

  const root = container.querySelector("#geo-root");

  async function loadAtlasCSV() {
    sheetStatus = "Chargement de l'atlas Geo_Pays...";
    render();
    try {
      const sep = GEO_PAYS_CSV_URL.includes("?") ? "&" : "?";
      let res = await fetch(`${GEO_PAYS_CSV_URL}${sep}t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) res = await fetch(GEO_PAYS_CSV_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const parsed = parseGeoPaysCSV(await res.text());
      if (parsed.length < 8) throw new Error("Atlas incomplet");
      countriesPool = parsed;
      sheetStatus = `✅ Atlas Geo_Pays connecté : ${parsed.length} pays classés sur 4 difficultés`;
    } catch (err) {
      countriesPool = [...FALLBACK_COUNTRIES];
      sheetStatus = `⚠️ Erreur Sheet (${err.message}) — liste de secours utilisée`;
    }
    render();
  }

  // Génère les distracteurs intelligents (même continent en priorité)
  function pickDistractors(targetCountry, field) {
    const targetVal = targetCountry[field];
    const sameCont = shuffle(countriesPool.filter((c) => c.iso !== targetCountry.iso && c.continent === targetCountry.continent && c[field] !== targetVal));
    const others = shuffle(countriesPool.filter((c) => c.iso !== targetCountry.iso && c.continent !== targetCountry.continent && c[field] !== targetVal));
    const chosen = [];
    const seen = new Set([normalizeStr(targetVal)]);
    for (const c of [...sameCont, ...others]) {
      const k = normalizeStr(c[field]);
      if (!seen.has(k)) {
        seen.add(k);
        chosen.push(c[field]);
        if (chosen.length === 3) break;
      }
    }
    return shuffle([targetVal, ...chosen]);
  }

  function buildQuestions(pool, count, mode, inputMode) {
    const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
    const subModes = ["flags", "capitals", "reverse_cap"];

    return picked.map((c, idx) => {
      const qType = mode === "mix" ? subModes[idx % subModes.length] : mode;
      const askCapital = qType === "capitals";
      const answer = askCapital ? c.capital : c.country;
      const accepted = askCapital
        ? [c.capital, ...c.capitalAliases]
        : [c.country, ...c.countryAliases];

      const choices = inputMode === "qcm"
        ? pickDistractors(c, askCapital ? "capital" : "country")
        : [];
      const answerIdx = choices.findIndex((x) => x === answer);

      return {
        qType,
        iso: c.iso,
        country: c.country,
        capital: c.capital,
        continent: c.continent,
        diff: c.diff,
        answer,
        accepted,
        choices,
        answerIdx: answerIdx >= 0 ? answerIdx : 0
      };
    });
  }

  async function startGame() {
    if (!ctx.isHost()) return;
    const pool = getFilteredCountries();
    if (pool.length < 4) {
      alert("Sélectionne au moins 4 pays disponibles dans tes filtres !");
      return;
    }

    const players = Object.values(ctx.getPlayers());
    if (players.length < 1) return;

    const roster = {};
    const scores = {};
    players.forEach((p) => {
      roster[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "" };
      scores[p.id] = { pts: 0, correct: 0, streak: 0, bestStreak: 0 };
    });

    const questions = buildQuestions(pool, cfgCount, cfgMode, cfgInput);
    const now = serverNow();
    lastAutoKey = null;
    renderedQuestionKey = null;
    clearTimeout(autoTimer);

    await ctx.setData("", {
      matchId: now,
      phase: "question",
      mode: cfgMode,
      inputMode: cfgInput,
      timeSec: cfgTimeSec,
      diffsLabel: DIFF_ORDER.filter((d) => selectedDiffs.has(d)).join("/"),
      roster,
      scores,
      questions,
      qIndex: 0,
      qStartedAt: now,
      qEndsAt: now + cfgTimeSec * 1000,
      answers: null
    });
  }

  async function submitMyAnswer({ choice = -1, text = "", isCorrect = false }) {
    if (!latestState || latestState.phase !== "question") return;
    const qIdx = latestState.qIndex || 0;
    if (latestState.answers?.[qIdx]?.[ctx.myId]) return;

    const now = serverNow();
    const totalMs = (latestState.timeSec || 15) * 1000;
    const remMs = Math.max(0, (latestState.qEndsAt || now) - now);
    const speedRatio = Math.max(0, Math.min(1, remMs / Math.max(1000, totalMs)));

    if (latestState.inputMode === "jetpunk") {
      if (isCorrect) fx.ok();
      else fx.ko();
    } else {
      fx.click();
    }

    await ctx.setData(`answers/${qIdx}/${ctx.myId}`, {
      choice,
      text: String(text || "").slice(0, 48),
      correct: Boolean(isCorrect),
      speedRatio: Math.round(speedRatio * 100) / 100,
      ts: now
    });
  }

  async function revealCurrentQuestion() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "question") return;
    clearTimeout(autoTimer);

    const qIdx = latestState.qIndex || 0;
    const q = (latestState.questions || [])[qIdx];
    const qAns = latestState.answers?.[qIdx] || {};
    const prevScores = latestState.scores || {};
    const roster = latestState.roster || {};
    const nextScores = {};
    const basePts = (DIFF_META[q?.diff]?.basePts) || 100;

    Object.keys(roster).forEach((pid) => {
      const cur = prevScores[pid] || { pts: 0, correct: 0, streak: 0, bestStreak: 0 };
      const a = qAns[pid];
      const ok = Boolean(a && a.correct);
      if (ok) {
        const newStreak = (cur.streak || 0) + 1;
        const speedBonus = Math.round((a.speedRatio || 0) * 60);
        const streakBonus = Math.min(75, Math.max(0, newStreak - 1) * 15);
        nextScores[pid] = {
          pts: (cur.pts || 0) + basePts + speedBonus + streakBonus,
          correct: (cur.correct || 0) + 1,
          streak: newStreak,
          bestStreak: Math.max(cur.bestStreak || 0, newStreak),
          lastGain: basePts + speedBonus + streakBonus
        };
      } else {
        nextScores[pid] = {
          pts: cur.pts || 0,
          correct: cur.correct || 0,
          streak: 0,
          bestStreak: cur.bestStreak || 0,
          lastGain: 0
        };
      }
    });

    await ctx.updateData("", {
      phase: "reveal",
      scores: nextScores,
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
        qEndsAt: now + (latestState.timeSec || 15) * 1000
      });
      return;
    }

    await ctx.updateData("", { phase: "ended" });
    publishFinalScores(latestState);
  }

  function publishFinalScores(st) {
    if (!ctx.isHost() || !st?.matchId || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const roster = st.roster || {};
    const scores = st.scores || {};
    const totalQ = (st.questions || []).length || 1;
    const modeInfo = GAME_MODES[st.mode] || GAME_MODES.mix;

    const ranked = Object.values(roster).map((p) => {
      const s = scores[p.id] || { pts: 0, correct: 0, bestStreak: 0 };
      return {
        ...p,
        pts: s.pts || 0,
        correct: s.correct || 0,
        bestStreak: s.bestStreak || 0,
        acc: Math.round(((s.correct || 0) / totalQ) * 100)
      };
    }).sort((a, b) => b.pts - a.pts);

    if (ranked.length === 0) return;

    // 1. Hall of Fame local Géographie (garde le record personnel par joueur)
    if (ctx.saveRecord) {
      ranked.forEach((r) => {
        const cleanKey = r.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 24) || r.id;
        const prev = allRecords[cleanKey];
        if (!prev || r.pts >= (prev.pts || 0)) {
          ctx.saveRecord("geographie", cleanKey, {
            name: r.name,
            color: r.color,
            pts: r.pts,
            correct: r.correct,
            total: totalQ,
            acc: r.acc,
            modeLabel: `${modeInfo.icon} ${modeInfo.label} (${st.inputMode === "jetpunk" ? "JetPunk" : "QCM"})`,
            diffsLabel: st.diffsLabel || "Mix",
            scoreLabel: `${r.pts} pts (${r.correct}/${totalQ})`,
            sortValue: r.pts,
            ts: Date.now()
          });
        }
      });
    }

    // 2. Passerelle vers le Grand Tableau du Hub
    const topPts = ranked[0].pts;
    ctx.publishScore?.(st.matchId, ranked.map((r) => ({
      name: r.name,
      color: r.color,
      pts: r.pts,
      best: r.pts,
      wins: r.pts === topPts && topPts > 0 ? 1 : 0,
      games: 1
    })), {
      title: `🌍 ${ranked[0].name} — ${modeInfo.label}`,
      scoreLabel: `${ranked[0].pts} pts (${ranked[0].acc}%)`,
      detail: `${st.inputMode === "jetpunk" ? "JetPunk" : "QCM"} • ${st.diffsLabel || ""} • ` + ranked.map((r) => `${r.name}: ${r.pts}`).join(" / "),
      sortValue: ranked[0].pts
    });
  }

  function renderPlayersBarHTML(state, qIdx, isReveal) {
    const rosterList = Object.values(state.roster || {});
    const qAns = state.answers?.[qIdx] || {};
    const scores = state.scores || {};
    return rosterList.map((p) => {
      const a = qAns[p.id];
      const sc = scores[p.id]?.pts || 0;
      const gain = scores[p.id]?.lastGain || 0;
      let cls = "geo-p-chip";
      let tag = "⏳";
      if (isReveal) {
        if (a?.correct) { cls += " right"; tag = `✅ +${gain}`; }
        else { cls += " miss"; tag = "❌"; }
      } else if (a) {
        cls += " answered"; tag = "✅";
      }
      return `<span class="${cls}">${avatarMarkup(p.avatar, p.color, 22)} ${ctx.esc(p.name)} <small style="color:#facc15;">${sc}</small> ${tag}</span>`;
    }).join("");
  }

  // --- RENDU ---
  function render() {
    const state = latestState || { phase: "setup" };
    const isHost = ctx.isHost();

    // PHASE 1 : CONFIGURATION + HALL OF FAME
    if (!state.phase || state.phase === "setup") {
      renderedQuestionKey = null;
      const nbPlayers = Object.keys(ctx.getPlayers()).length;
      const pool = getFilteredCountries();
      const hofList = Object.values(allRecords || {}).filter((r) => r && typeof r.pts === "number").sort((a, b) => b.pts - a.pts);

      root.innerHTML = `
        <div class="card geo-box">
          <div class="geo-status">
            <span>${ctx.esc(sheetStatus)}</span>
            <button type="button" id="geo-reload" class="btn-ghost btn-mini">↻ Actualiser Sheet</button>
          </div>

          ${isHost ? `
            <h3 style="color:#22c55e;">🌍 1. Choisis le mode (${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""})</h3>

            <div class="geo-mode-grid">
              ${Object.values(GAME_MODES).map((m) => `
                <button type="button" class="geo-mode-btn ${cfgMode === m.id ? "active" : ""}" data-mode="${m.id}">
                  <strong>${m.icon} ${m.label}</strong>
                  <small>${m.desc}</small>
                </button>
              `).join("")}
            </div>

            <div class="geo-opt-grid">
              <div class="geo-opt-card">
                <strong style="font-size:0.86rem;color:#ffb703;">🎯 Style de réponse</strong>
                <div class="geo-row">
                  <button type="button" class="geo-chip ${cfgInput === "qcm" ? "active" : ""}" style="--cc:#00d4ff;" data-inp="qcm">🎯 QCM (4 choix)</button>
                  <button type="button" class="geo-chip ${cfgInput === "jetpunk" ? "active" : ""}" style="--cc:#ff006e;" data-inp="jetpunk">⌨️ Saisie JetPunk</button>
                </div>
              </div>

              <div class="geo-opt-card">
                <strong style="font-size:0.86rem;color:#ffb703;">📏 Manche & Chrono</strong>
                <div class="geo-row">
                  ${[10, 15, 20, 30].map((n) => `
                    <button type="button" class="geo-chip ${cfgCount === n ? "active" : ""}" style="--cc:#00d4ff;" data-cnt="${n}">${n} Q</button>
                  `).join("")}
                </div>
                <div class="geo-row">
                  ${[{ s: 10, l: "⚡ 10s" }, { s: 15, l: "⏱️ 15s" }, { s: 25, l: "🧘 25s" }].map((t) => `
                    <button type="button" class="geo-chip ${cfgTimeSec === t.s ? "active" : ""}" style="--cc:#facc15;" data-sec="${t.s}">${t.l}</button>
                  `).join("")}
                </div>
              </div>

              <div class="geo-opt-card">
                <strong style="font-size:0.86rem;color:#ffb703;">🔥 Difficultés actives</strong>
                <div class="geo-row">
                  ${DIFF_ORDER.map((d) => {
                    const meta = DIFF_META[d];
                    const cnt = countriesPool.filter((c) => c.diff === d && selectedContinents.has(c.continent)).length;
                    return `
                      <button type="button" class="geo-chip ${selectedDiffs.has(d) ? "active" : ""}" style="--cc:${meta.color};" data-diff="${d}">
                        ${meta.icon} ${d} (${cnt})
                      </button>
                    `;
                  }).join("")}
                </div>
              </div>

              <div class="geo-opt-card">
                <strong style="font-size:0.86rem;color:#ffb703;">🗺️ Continents actifs</strong>
                <div class="geo-row">
                  ${CONTINENT_ORDER.map((cont) => `
                    <button type="button" class="geo-chip ${selectedContinents.has(cont) ? "active" : ""}" style="--cc:#22c55e;" data-cont="${cont}">
                      ${selectedContinents.has(cont) ? "✓" : "+"} ${cont}
                    </button>
                  `).join("")}
                </div>
              </div>
            </div>

            <button type="button" id="geo-start" class="btn-primary" ${pool.length < 4 ? "disabled" : ""}>
              ${pool.length < 4
                ? "SÉLECTIONNE AU MOINS 4 PAYS DANS LES FILTRES"
                : `🌍 LANCER : ${GAME_MODES[cfgMode].label.toUpperCase()} (${Math.min(cfgCount, pool.length)} / ${pool.length} PAYS DISPO)`}
            </button>
          ` : `
            <div style="text-align:center;padding:20px 10px;">
              <div style="font-size:2.6rem;margin-bottom:8px;">🌍</div>
              <h3>En attente de l'hôte...</h3>
              <p class="subtitle">L'hôte choisit les continents, les difficultés et le mode (QCM ou JetPunk).</p>
            </div>
          `}

          <div class="geo-hof-box">
            <strong style="color:#22c55e;font-size:0.94rem;">🏆 Records All-Time Géographie</strong>
            ${hofList.length > 0 ? hofList.slice(0, 10).map((r, i) => {
              const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
              return `
                <div class="geo-hof-row">
                  <span>${medal} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong> <small style="color:#94a3b8;">• ${ctx.esc(r.modeLabel || "")}</small></span>
                  <strong style="color:#ffb703;">${ctx.esc(r.scoreLabel || `${r.pts} pts`)}</strong>
                </div>
              `;
            }).join("") : `
              <div style="font-size:0.82rem;color:#94a3b8;">Aucun record pour l'instant — lance une première manche !</div>
            `}
          </div>
        </div>
      `;

      root.querySelector("#geo-reload")?.addEventListener("click", loadAtlasCSV);
      if (isHost) {
        root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { cfgMode = b.dataset.mode; render(); }));
        root.querySelectorAll("[data-inp]").forEach((b) => b.addEventListener("click", () => { cfgInput = b.dataset.inp; render(); }));
        root.querySelectorAll("[data-cnt]").forEach((b) => b.addEventListener("click", () => { cfgCount = Number(b.dataset.cnt); render(); }));
        root.querySelectorAll("[data-sec]").forEach((b) => b.addEventListener("click", () => { cfgTimeSec = Number(b.dataset.sec); render(); }));
        root.querySelectorAll("[data-diff]").forEach((b) => b.addEventListener("click", () => {
          const d = b.dataset.diff;
          if (selectedDiffs.has(d)) { if (selectedDiffs.size > 1) selectedDiffs.delete(d); }
          else selectedDiffs.add(d);
          render();
        }));
        root.querySelectorAll("[data-cont]").forEach((b) => b.addEventListener("click", () => {
          const c = b.dataset.cont;
          if (selectedContinents.has(c)) { if (selectedContinents.size > 1) selectedContinents.delete(c); }
          else selectedContinents.add(c);
          render();
        }));
        root.querySelector("#geo-start")?.addEventListener("click", startGame);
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
      const diffInfo = DIFF_META[q.diff] || DIFF_META.Facile;

      // Gestion des transitions automatiques côté Hôte
      if (isHost) {
        const connected = ctx.getPlayers();
        const activeIds = rosterList.map((p) => p.id).filter((id) => connected[id]);
        const allAnswered = activeIds.length > 0 && activeIds.every((id) => Boolean(qAns[id]));

        if (!isReveal && allAnswered) {
          const k = `rev_${state.matchId}_${qIdx}`;
          if (lastAutoKey !== k) {
            lastAutoKey = k;
            clearTimeout(autoTimer);
            autoTimer = setTimeout(revealCurrentQuestion, 320);
          }
        } else if (isReveal) {
          const k = `nxt_${state.matchId}_${qIdx}`;
          if (lastAutoKey !== k) {
            lastAutoKey = k;
            clearTimeout(autoTimer);
            autoTimer = setTimeout(advanceFromReveal, 2600);
          }
        }
      }

      // Mise à jour chirurgicale sans casser le focus clavier en mode JetPunk !
      const qKey = `${state.matchId}_${qIdx}_${state.phase}_${Boolean(myAns)}`;
      if (!isReveal && state.inputMode === "jetpunk" && renderedQuestionKey === qKey) {
        const pBar = root.querySelector("#geo-players-bar");
        if (pBar) pBar.innerHTML = renderPlayersBarHTML(state, qIdx, false);
        return;
      }
      renderedQuestionKey = qKey;

      // Bruitage au moment de la révélation (en QCM)
      const revSoundId = `${state.matchId}_${qIdx}`;
      if (isReveal && revealedSoundKey !== revSoundId) {
        revealedSoundKey = revSoundId;
        if (state.inputMode === "qcm" && myAns) {
          if (myAns.correct) fx.ok();
          else fx.ko();
        }
      }

      // Construction du bloc visuel selon qType
      let stageHTML = "";
      if (q.qType === "flags") {
        stageHTML = `
          <div class="geo-q-label">🏳️ Quel est ce pays ? (${ctx.esc(q.continent)})</div>
          <div class="geo-flag-frame">
            <img class="geo-flag-img" src="${flagUrl(q.iso, 320)}" alt="Drapeau" onerror="this.style.display='none'" />
          </div>
        `;
      } else if (q.qType === "capitals") {
        stageHTML = `
          <div class="geo-q-label">🏛️ Quelle est la capitale de ce pays ?</div>
          <div class="geo-row" style="justify-content:center;gap:12px;">
            <img class="geo-flag-mini" src="${flagUrl(q.iso, 80)}" alt="" onerror="this.style.display='none'" />
            <div class="geo-q-main">${ctx.esc(q.country)}</div>
          </div>
          <small style="color:#94a3b8;font-weight:700;">Continent : ${ctx.esc(q.continent)}</small>
        `;
      } else {
        stageHTML = `
          <div class="geo-q-label">🧭 De quel pays cette ville est-elle la capitale ?</div>
          <div class="geo-q-main" style="color:#00d4ff;">${ctx.esc(q.capital)}</div>
          <small style="color:#94a3b8;font-weight:700;">Continent : ${ctx.esc(q.continent)}</small>
        `;
      }

      // Zone de réponse : QCM ou JetPunk
      let answerZoneHTML = "";
      if (state.inputMode === "qcm") {
        answerZoneHTML = `
          <div class="geo-choices">
            ${(q.choices || []).map((ch, idx) => {
              const picked = myAns && myAns.choice === idx;
              let cls = "geo-choice-btn";
              if (isReveal) {
                if (idx === q.answerIdx) cls += " correct";
                else if (picked) cls += " wrong";
              } else if (picked) {
                cls += " picked";
              }
              return `
                <button type="button" class="${cls}" data-ch="${idx}" ${(!amInRoster || Boolean(myAns) || isReveal) ? "disabled" : ""}>
                  ${ctx.esc(ch)}
                </button>
              `;
            }).join("")}
          </div>
        `;
      } else {
        if (!amInRoster) {
          answerZoneHTML = `<p class="hint" style="text-align:center;">Mode spectateur.</p>`;
        } else if (myAns) {
          answerZoneHTML = `
            <div class="geo-jp-locked ${myAns.correct ? "ok" : "ko"}">
              ${myAns.correct
                ? `✅ TROUVÉ ! « ${ctx.esc(q.answer)} » — en attente des autres...`
                : `⏭️ Passé — réponse révélée dans un instant...`}
            </div>
          `;
        } else if (!isReveal) {
          answerZoneHTML = `
            <form id="geo-jp-form" class="geo-jp-form">
              <input
                id="geo-type-input"
                type="text"
                maxlength="42"
                placeholder="${q.qType === "capitals" ? "Tape la capitale (validation auto)..." : "Tape le nom du pays (validation auto)..."}"
                autocomplete="off"
                spellcheck="false"
              />
              <button type="submit" class="btn-primary" style="padding:10px 16px;">OK</button>
              <button type="button" id="geo-jp-pass" class="btn-ghost" style="padding:10px 14px;">Passer</button>
            </form>
          `;
        }
      }

      const remSec = isReveal ? 0 : Math.max(0, Math.ceil(((state.qEndsAt || 0) - serverNow()) / 1000));

      root.innerHTML = `
        <div class="card geo-box">
          <div class="geo-head-bar">
            <div class="geo-row">
              <span class="role-badge">QUESTION ${qIdx + 1} / ${questions.length}</span>
              <span class="geo-diff-pill" style="--dc:${diffInfo.color};">${diffInfo.icon} ${ctx.esc(q.diff)}</span>
              <span style="font-size:0.78rem;color:#94a3b8;font-weight:700;">${state.inputMode === "jetpunk" ? "⌨️ JetPunk" : "🎯 QCM"}</span>
            </div>
            <strong id="geo-sec-txt" style="font-size:1.1rem;color:${remSec <= 5 ? "#ef4444" : "#00d4ff"};">
              ${isReveal ? "RÉPONSE" : `⏱️ ${remSec}s`}
            </strong>
          </div>

          <div class="geo-timer-wrap">
            <div id="geo-timer-fill" class="geo-timer-fill ${remSec <= 5 ? "low" : ""}" style="width:${isReveal ? 0 : 100}%;"></div>
          </div>

          <div class="geo-stage-card">${stageHTML}</div>

          ${answerZoneHTML}

          ${isReveal ? `
            <div class="geo-reveal-card">
              <img class="geo-flag-mini" src="${flagUrl(q.iso, 80)}" alt="" onerror="this.style.display='none'" />
              <span>
                <strong style="color:#4ade80;font-size:1.05rem;">${ctx.esc(q.country)}</strong>
                • Capitale : <strong style="color:#ffb703;">${ctx.esc(q.capital)}</strong>
                <small style="color:#94a3b8;">(${ctx.esc(q.continent)})</small>
              </span>
            </div>
          ` : ""}

          <div id="geo-players-bar" class="geo-players-bar">${renderPlayersBarHTML(state, qIdx, isReveal)}</div>

          ${isHost ? `
            <div class="geo-row" style="justify-content:center;">
              ${isReveal
                ? `<button type="button" id="geo-next" class="btn-primary">${qIdx + 1 < questions.length ? "▶ QUESTION SUIVANTE" : "🏆 VOIR LE PODIUM"}</button>`
                : `<button type="button" id="geo-force-rev" class="btn-ghost btn-mini">⚡ Révéler maintenant</button>`
              }
            </div>
          ` : ""}
        </div>
      `;

      // Événements QCM
      root.querySelectorAll("[data-ch]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.ch);
          submitMyAnswer({ choice: idx, text: q.choices[idx], isCorrect: idx === q.answerIdx });
        });
      });

      // Événements JetPunk (validation instantanée dès que le mot correspond !)
      const jpInput = root.querySelector("#geo-type-input");
      const jpForm = root.querySelector("#geo-jp-form");
      if (jpInput) {
        jpInput.focus();
        jpInput.addEventListener("input", () => {
          if (isGeoAnswerMatch(jpInput.value, q.accepted, false)) {
            submitMyAnswer({ text: jpInput.value, isCorrect: true });
          }
        });
      }
      if (jpForm) {
        jpForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const val = jpInput ? jpInput.value : "";
          if (isGeoAnswerMatch(val, q.accepted, true)) {
            submitMyAnswer({ text: val, isCorrect: true });
          } else if (jpInput) {
            fx.ko();
            jpForm.classList.remove("geo-jp-shake");
            void jpForm.offsetWidth;
            jpForm.classList.add("geo-jp-shake");
            jpInput.select();
          }
        });
      }
      root.querySelector("#geo-jp-pass")?.addEventListener("click", () => {
        submitMyAnswer({ text: "", isCorrect: false });
      });

      root.querySelector("#geo-force-rev")?.addEventListener("click", revealCurrentQuestion);
      root.querySelector("#geo-next")?.addEventListener("click", advanceFromReveal);
      return;
    }

    // PHASE 4 : PODIUM FINAL
    if (state.phase === "ended") {
      renderedQuestionKey = null;
      const scores = state.scores || {};
      const totalQ = questions.length || 1;
      const modeInfo = GAME_MODES[state.mode] || GAME_MODES.mix;

      if (revealedSoundKey !== `end_${state.matchId}`) {
        revealedSoundKey = `end_${state.matchId}`;
        fx.fanfare();
      }

      const ranked = rosterList.map((p) => {
        const s = scores[p.id] || { pts: 0, correct: 0, bestStreak: 0 };
        return { ...p, pts: s.pts || 0, correct: s.correct || 0, bestStreak: s.bestStreak || 0, acc: Math.round(((s.correct || 0) / totalQ) * 100) };
      }).sort((a, b) => b.pts - a.pts);

      root.innerHTML = `
        <div class="card geo-box" style="text-align:center;">
          <div class="badge" style="margin:0 auto;">${modeInfo.icon} ${ctx.esc(modeInfo.label.toUpperCase())} • ${state.inputMode === "jetpunk" ? "JETPUNK" : "QCM"}</div>
          <h2 style="color:#22c55e;font-size:1.75rem;">🏆 Podium Géographie</h2>
          <p class="subtitle">Difficultés : ${ctx.esc(state.diffsLabel || "Mix")} • ${totalQ} questions</p>

          <div style="display:flex;flex-direction:column;gap:8px;text-align:left;">
            ${ranked.map((r, i) => {
              const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
              return `
                <div class="geo-res-row ${i === 0 ? "top1" : ""}">
                  <div class="geo-row">
                    <span style="font-size:1.15rem;font-weight:900;">${medal}</span>
                    ${avatarMarkup(r.avatar, r.color, 34)}
                    <div>
                      <div style="font-weight:900;color:${r.color};">${ctx.esc(r.name)}</div>
                      <small style="color:#94a3b8;">${r.correct}/${totalQ} (${r.acc}%) • 🔥 Série max : ${r.bestStreak}</small>
                    </div>
                  </div>
                  <strong style="font-size:1.2rem;color:#ffb703;">${r.pts} pts</strong>
                </div>
              `;
            }).join("")}
          </div>

          ${isHost ? `
            <div class="geo-row" style="justify-content:center;margin-top:6px;">
              <button type="button" id="geo-replay" class="btn-primary">🔄 REJOUER LA MÊME CONFIG</button>
              <button type="button" id="geo-setup" class="btn-ghost">⚙️ Changer mode / filtres</button>
            </div>
          ` : `<p class="hint">En attente de l'hôte...</p>`}
        </div>
      `;

      root.querySelector("#geo-replay")?.addEventListener("click", startGame);
      root.querySelector("#geo-setup")?.addEventListener("click", () => ctx.setData("", { phase: "setup" }));
    }
  }

  // Horloge fluide 100ms
  const tickInterval = setInterval(() => {
    if (!latestState || latestState.phase !== "question") return;
    const totalMs = (latestState.timeSec || 15) * 1000;
    const remMs = Math.max(0, (latestState.qEndsAt || 0) - serverNow());
    const pct = Math.max(0, Math.min(100, (remMs / totalMs) * 100));
    const sec = Math.ceil(remMs / 1000);

    const fill = root.querySelector("#geo-timer-fill");
    const txt = root.querySelector("#geo-sec-txt");
    if (fill) {
      fill.style.width = `${pct}%`;
      fill.classList.toggle("low", sec <= 5);
    }
    if (txt) {
      txt.textContent = `⏱️ ${sec}s`;
      txt.style.color = sec <= 5 ? "#ef4444" : "#00d4ff";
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
    ctx.listenRecords("geographie", (recs) => {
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
      renderedQuestionKey = null;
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

  loadAtlasCSV();
  render();
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
