// =========================================================
// GÉOGRAPHIE GAMES V4 — QUIZ GÉO & CULTURE FRANCE SÉPARÉS + MUR DE LA HONTE PARTOUT
// =========================================================

const GEO_PAYS_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT4LWHM3O6ZfApnqkWHXrUUUo1po4Ex-tN4pBRuh78ii8zl7pcvUiaNooxLeqPJ_V0uGE-QAER22PuY/pub?gid=1777413702&single=true&output=csv";
const GEO_CULTURE_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT4LWHM3O6ZfApnqkWHXrUUUo1po4Ex-tN4pBRuh78ii8zl7pcvUiaNooxLeqPJ_V0uGE-QAER22PuY/pub?gid=1349632882&single=true&output=csv";
const WORLD_ATLAS_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const DIFF_ORDER = ["Facile", "Moyen", "Difficile", "Expert"];
const CONTINENT_ORDER = ["Europe", "Amériques", "Asie", "Afrique", "Océanie"];
const BASE_MODE_IDS = ["map_click", "map_name", "flags", "capitals", "reverse_cap", "culture_geo", "culture_france"];

// Multiplicateurs par difficulté : un 50% en Expert (~2750+ pts) domine largement un 100% en Facile (~1510 pts)
const DIFF_META = {
  Facile:    { icon: "🟢", color: "#22c55e", mult: 1.0, basePts: 100 },
  Moyen:     { icon: "🟡", color: "#facc15", mult: 2.0, basePts: 200 },
  Difficile: { icon: "🔴", color: "#f97316", mult: 3.5, basePts: 350 },
  Expert:    { icon: "💀", color: "#c084fc", mult: 5.5, basePts: 550 }
};

const JETPUNK_MULT = 1.2;

const GAME_MODES = {
  map_click:      { id: "map_click",      icon: "🗺️", label: "Clique sur la Carte", desc: "Localise le pays demandé sur la carte interactive" },
  map_name:       { id: "map_name",       icon: "🔍", label: "Pays sur la Carte",   desc: "Un pays s'illumine sur la carte — devine son nom" },
  flags:          { id: "flags",          icon: "🏳️", label: "Drapeaux HD",         desc: "Reconnais le pays à son drapeau haute définition" },
  capitals:       { id: "capitals",       icon: "🏛️", label: "Capitales",            desc: "Trouve la capitale du pays affiché" },
  reverse_cap:    { id: "reverse_cap",    icon: "🧭", label: "Pays par Capitale",    desc: "Retrouve le pays à partir de sa capitale" },
  culture_geo:    { id: "culture_geo",    icon: "🌍", label: "Quiz Géo",             desc: "Reliefs, fleuves, records du monde & Fun Facts" },
  culture_france: { id: "culture_france", icon: "🇫🇷", label: "Culture France",      desc: "Géo, régions, gastronomie, histoire & patrimoine" },
  mix:            { id: "mix",            icon: "🔄", label: "Grand Mix Mondial",    desc: "Active les 7 modes simultanément en un clic" }
};

// Correspondance complète ISO 3166-1 numérique (world-atlas) -> ISO2 (Geo_Pays)
const NUM_TO_ISO2 = {
  "004":"af","008":"al","012":"dz","020":"ad","024":"ao","028":"ag","032":"ar","051":"am","036":"au","040":"at",
  "031":"az","044":"bs","048":"bh","050":"bd","052":"bb","112":"by","056":"be","084":"bz","204":"bj","064":"bt",
  "068":"bo","070":"ba","072":"bw","076":"br","096":"bn","100":"bg","854":"bf","108":"bi","116":"kh","120":"cm",
  "124":"ca","132":"cv","140":"cf","148":"td","152":"cl","156":"cn","170":"co","174":"km","178":"cg","180":"cd",
  "188":"cr","384":"ci","191":"hr","192":"cu","196":"cy","203":"cz","208":"dk","262":"dj","212":"dm","214":"do",
  "218":"ec","818":"eg","222":"sv","226":"gq","232":"er","233":"ee","748":"sz","231":"et","242":"fj","246":"fi",
  "250":"fr","266":"ga","270":"gm","268":"ge","276":"de","288":"gh","300":"gr","308":"gd","320":"gt","324":"gn",
  "624":"gw","328":"gy","332":"ht","340":"hn","348":"hu","352":"is","356":"in","360":"id","364":"ir","368":"iq",
  "372":"ie","376":"il","380":"it","388":"jm","392":"jp","400":"jo","398":"kz","404":"ke","296":"ki","408":"kp",
  "410":"kr","414":"kw","417":"kg","418":"la","428":"lv","422":"lb","426":"ls","430":"lr","434":"ly","438":"li",
  "440":"lt","442":"lu","450":"mg","454":"mw","458":"my","462":"mv","466":"ml","470":"mt","584":"mh","478":"mr",
  "480":"mu","484":"mx","583":"fm","498":"md","492":"mc","496":"mn","499":"me","504":"ma","508":"mz","104":"mm",
  "516":"na","520":"nr","524":"np","528":"nl","554":"nz","558":"ni","562":"ne","566":"ng","807":"mk","578":"no",
  "512":"om","586":"pk","585":"pw","275":"ps","591":"pa","598":"pg","600":"py","604":"pe","608":"ph","616":"pl",
  "620":"pt","634":"qa","642":"ro","643":"ru","646":"rw","659":"kn","662":"lc","670":"vc","882":"ws","674":"sm",
  "678":"st","682":"sa","686":"sn","688":"rs","690":"sc","694":"sl","702":"sg","703":"sk","705":"si","090":"sb",
  "706":"so","710":"za","728":"ss","724":"es","144":"lk","729":"sd","740":"sr","752":"se","756":"ch","760":"sy",
  "158":"tw","762":"tj","834":"tz","764":"th","626":"tl","768":"tg","776":"to","780":"tt","788":"tn","792":"tr",
  "795":"tm","798":"tv","800":"ug","804":"ua","784":"ae","826":"gb","840":"us","858":"uy","860":"uz","548":"vu",
  "336":"va","862":"ve","704":"vn","887":"ye","894":"zm","716":"zw"
};

const CONTINENT_VIEWS = {
  "Monde":     { lon: 12,  lat: 15,  zoom: 1.0 },
  "Europe":    { lon: 14,  lat: 52,  zoom: 3.7 },
  "Amériques": { lon: -78, lat: 10,  zoom: 1.85 },
  "Asie":      { lon: 92,  lat: 30,  zoom: 2.35 },
  "Afrique":   { lon: 20,  lat: 1,   zoom: 2.25 },
  "Océanie":   { lon: 146, lat: -22, zoom: 2.85 }
};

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

// Cache global de la géométrie vectorielle de la carte du monde (1 seul chargement par session)
let cachedWorldMap = null;
let worldMapPromise = null;

async function ensureWorldMapData() {
  if (cachedWorldMap) return cachedWorldMap;
  if (!worldMapPromise) {
    worldMapPromise = (async () => {
      const [d3Geo, topojson, topoRes] = await Promise.all([
        import("https://cdn.jsdelivr.net/npm/d3-geo@3/+esm"),
        import("https://cdn.jsdelivr.net/npm/topojson-client@3/+esm"),
        fetch(WORLD_ATLAS_URL)
      ]);
      if (!topoRes.ok) throw new Error(`Atlas HTTP ${topoRes.status}`);
      const topo = await topoRes.json();
      const geo = topojson.feature(topo, topo.objects.countries);

      const projection = d3Geo.geoNaturalEarth1().fitExtent([[10, 10], [950, 490]], { type: "Sphere" });
      const pathGen = d3Geo.geoPath(projection);
      const sphereD = pathGen({ type: "Sphere" });

      const paths = [];
      const polyIsos = new Set();
      const tinyIsos = new Set();

      for (const f of geo.features) {
        const numId = String(f.id ?? "").padStart(3, "0");
        if (numId === "010") continue; // Exclut l'Antarctique
        const d = pathGen(f);
        if (!d) continue;
        const iso = NUM_TO_ISO2[numId] || "";
        const bounds = pathGen.bounds(f);
        const bw = Math.abs(bounds[1][0] - bounds[0][0]);
        const bh = Math.abs(bounds[1][1] - bounds[0][1]);
        if (iso) {
          polyIsos.add(iso);
          if (bw < 11 && bh < 11) tinyIsos.add(iso);
        }
        paths.push({ iso, d });
      }

      cachedWorldMap = { projection, sphereD, paths, polyIsos, tinyIsos };
      return cachedWorldMap;
    })().catch((err) => {
      worldMapPromise = null;
      throw err;
    });
  }
  return worldMapPromise;
}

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
  if (!inp) return false;
  const inpClean = stripArticle(inp);

  for (const rawTarget of acceptedList || []) {
    const tgt = normalizeStr(rawTarget);
    if (!tgt) continue;
    const tgtClean = stripArticle(tgt);
    if (inp === tgt || inpClean === tgtClean) return true;
    if (allowTinyTypo && tgtClean.length >= 7 && Math.abs(inpClean.length - tgtClean.length) <= 1) {
      if (levenshtein(inpClean, tgtClean) <= 1) return true;
    }
  }
  return false;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function normalizeDiff(raw) {
  const s = normalizeStr(raw);
  if (s.includes("exp")) return "Expert";
  if (s.includes("diff")) return "Difficile";
  if (s.includes("moy")) return "Moyen";
  return "Facile";
}

function isLegacyCultureCat(cat) {
  const s = normalizeStr(cat);
  return s === "capitales" || s === "capitale" || s === "drapeaux" || s === "drapeau";
}

function isFranceCultureCat(cat) {
  const s = normalizeStr(cat);
  return s.includes("france") || s.includes("francais") || s.includes("hexagone");
}

function isCultureQuestionType(qType) {
  return qType === "culture_geo" || qType === "culture_france" || qType === "culture";
}

function splitAliases(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "-") return [];
  return s.split(/[|;]/).map((x) => x.trim()).filter((x) => x && x !== "-");
}

function flagUrl(iso, width = 320) {
  const code = String(iso || "").trim().toLowerCase();
  return code && code !== "-" ? `https://flagcdn.com/w${width}/${code}.png` : "";
}

function formatModesLabel(modesList) {
  const arr = Array.isArray(modesList) ? modesList.filter((m) => GAME_MODES[m] && m !== "mix") : [];
  if (arr.length === 0 || arr.length >= BASE_MODE_IDS.length) {
    return `${GAME_MODES.mix.icon} ${GAME_MODES.mix.label}`;
  }
  if (arr.length === 1) {
    const m = GAME_MODES[arr[0]];
    return `${m.icon} ${m.label}`;
  }
  return `🎛️ À la carte (${arr.map((id) => GAME_MODES[id].icon).join(" ")})`;
}

function getRecordRating(r) {
  if (!r) return 0;
  if (typeof r.rating === "number") return r.rating;
  const total = Math.max(1, Number(r.total) || 15);
  return Math.round(((Number(r.pts) || 0) / total) * 10);
}

function parseCSVRows(text) {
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
  return rows;
}

function parseGeoPaysCSV(text) {
  return parseCSVRows(text).slice(1).map((r) => ({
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

function parseCultureCSV(text) {
  return parseCSVRows(text).slice(1).map((r) => {
    const cat = (r[0] || "Culture Géo").trim();
    const flagRaw = (r[3] || "").trim().toLowerCase();
    const ans = (r[4] || "").trim();
    const choices = [r[6], r[7], r[8], r[9]].map((x) => (x || "").trim()).filter(Boolean);
    return {
      cat,
      diff: normalizeDiff(r[1]),
      question: (r[2] || "").trim(),
      iso: flagRaw && flagRaw !== "-" ? flagRaw : "",
      answer: ans,
      aliases: splitAliases(r[5]),
      choices,
      funFact: (r[10] || "").trim()
    };
  }).filter((q) => q.question && q.answer && q.choices.length >= 2 && !isLegacyCultureCat(q.cat));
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
    beep: (isGo = false) => tone(isGo ? 880 : 520, isGo ? 0.22 : 0.11, "sine", 0.2),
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
  let countryByIso = new Map(FALLBACK_COUNTRIES.map((c) => [c.iso, c]));
  let cultureGeoPool = [];
  let cultureFrancePool = [];
  let cultureGeoCategories = [];
  let cultureFranceCategories = [];
  let worldMapReady = false;
  let sheetStatus = "Chargement Atlas 196 pays + Quiz Géo + Culture France + Carte interactive...";

  // Configuration Hôte (modes à la carte + filtres)
  let selectedModes = new Set(["map_click"]);
  let cfgInput = "qcm"; // "qcm" | "jetpunk"
  let cfgCount = 15;
  let cfgTimeSec = 18;
  let selectedDiffs = new Set(["Facile", "Moyen"]);
  let selectedContinents = new Set([...CONTINENT_ORDER]);
  let selectedGeoCats = new Set();
  let selectedFranceCats = new Set();
  let cultureCatsInitialized = false;
  let hofDiffFilter = "ALL";

  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let renderedQuestionKey = null;
  let lastAutoKey = null;
  let publishedMatchId = null;
  let revealedSoundKey = null;
  let lastCdShown = null;
  let autoTimer = null;
  let preservedViewBox = null;

  // Suivi JetPunk local (tentatives ratées + brouillon révélés uniquement au reveal)
  let jpTrackedQKey = null;
  let localJpAttempts = [];
  let jpDraftTimer = null;

  function avatarMarkup(avatar, color, size = 28) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(avatar) : "";
    if (!src) return `<span style="width:${size}px;height:${size}px;border-radius:50%;background:${color};display:inline-block;flex-shrink:0;"></span>`;
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${color};object-fit:cover;background:#090b14;flex-shrink:0;" />`;
  }

  function hasCountryModeSelected() {
    return [...selectedModes].some((m) => m !== "culture_geo" && m !== "culture_france");
  }

  function isGrandMixSelected() {
    return BASE_MODE_IDS.every((id) => selectedModes.has(id));
  }

  function getFilteredCountries() {
    return countriesPool.filter((c) => selectedDiffs.has(c.diff) && selectedContinents.has(c.continent));
  }

  function getFilteredCultureGeo() {
    return cultureGeoPool.filter((q) => {
      if (!selectedDiffs.has(q.diff)) return false;
      if (selectedGeoCats.size > 0 && !selectedGeoCats.has(q.cat)) return false;
      return true;
    });
  }

  function getFilteredCultureFrance() {
    return cultureFrancePool.filter((q) => {
      if (!selectedDiffs.has(q.diff)) return false;
      if (selectedFranceCats.size > 0 && !selectedFranceCats.has(q.cat)) return false;
      return true;
    });
  }

  function getAvailableQuestionCount() {
    let total = 0;
    if (hasCountryModeSelected()) total += getFilteredCountries().length;
    if (selectedModes.has("culture_geo")) total += getFilteredCultureGeo().length;
    if (selectedModes.has("culture_france")) total += getFilteredCultureFrance().length;
    return total;
  }

  function pushJetPunkDraft(qIdx, draftVal = "") {
    if (!latestState || latestState.phase !== "question") return;
    if (!latestState.roster?.[ctx.myId]) return;
    if (latestState.answers?.[qIdx]?.[ctx.myId]) return;
    ctx.setData(`drafts/${qIdx}/${ctx.myId}`, {
      attempts: localJpAttempts.slice(-3),
      draft: String(draftVal || "").trim().slice(0, 36)
    });
  }

  container.innerHTML = `
    <style>
      #geo-root { display: flex; flex-direction: column; gap: 14px; }
      .geo-box { display: flex; flex-direction: column; gap: 13px; }
      .geo-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      .geo-status {
        font-size: 0.78rem; padding: 7px 12px; border-radius: 10px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
        display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
        color: #cbd5e1;
      }

      .geo-mode-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 9px; }
      .geo-mode-btn {
        position: relative; padding: 11px; border-radius: 12px; text-align: left;
        background: rgba(10, 14, 26, 0.92); border: 1.5px solid rgba(255,255,255,0.14);
        color: #f8fafc; cursor: pointer; transition: 0.14s;
      }
      .geo-mode-btn.active {
        border-color: #22c55e; background: rgba(34, 197, 94, 0.18);
        box-shadow: 0 0 16px rgba(34, 197, 94, 0.25);
      }
      .geo-mode-btn.france-btn.active {
        border-color: #3b82f6; background: rgba(59, 130, 246, 0.2);
        box-shadow: 0 0 16px rgba(59, 130, 246, 0.28);
      }
      .geo-mode-btn.mix-btn.active {
        border-color: #00d4ff; background: rgba(0, 212, 255, 0.18);
        box-shadow: 0 0 18px rgba(0, 212, 255, 0.28);
      }
      .geo-mode-check {
        position: absolute; top: 8px; right: 9px; font-size: 0.72rem; font-weight: 900;
        padding: 1px 6px; border-radius: 99px; background: rgba(255,255,255,0.08); color: #64748b;
      }
      .geo-mode-btn.active .geo-mode-check { background: #22c55e; color: #04130a; }
      .geo-mode-btn.france-btn.active .geo-mode-check { background: #60a5fa; color: #041024; }
      .geo-mode-btn.mix-btn.active .geo-mode-check { background: #00d4ff; color: #04131c; }
      .geo-mode-btn strong { display: block; font-size: 0.9rem; margin-bottom: 3px; padding-right: 24px; }
      .geo-mode-btn small { color: #94a3b8; font-size: 0.74rem; line-height: 1.25; display: block; }

      .geo-opt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
      .geo-opt-card {
        background: rgba(8, 11, 22, 0.92); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px; padding: 11px; display: flex; flex-direction: column; gap: 8px;
      }
      .geo-chip {
        padding: 6px 10px; border-radius: 9px; font-size: 0.78rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer; transition: 0.12s;
      }
      .geo-chip.active {
        border-color: var(--cc, #00d4ff); color: #ffffff;
        background: color-mix(in srgb, var(--cc, #00d4ff) 22%, rgba(10, 14, 26, 0.92));
        box-shadow: 0 0 12px color-mix(in srgb, var(--cc, #00d4ff) 28%, transparent);
      }
      .geo-scale-note {
        font-size: 0.74rem; color: #94a3b8; line-height: 1.35;
        padding: 7px 10px; border-radius: 9px;
        background: rgba(192, 132, 252, 0.08); border: 1px solid rgba(192, 132, 252, 0.25);
      }

      /* EN-TÊTE & CHRONO */
      .geo-head-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
      .geo-diff-pill {
        font-size: 0.72rem; font-weight: 900; padding: 3px 10px; border-radius: 99px;
        border: 1.5px solid var(--dc); color: var(--dc); background: rgba(0,0,0,0.45);
        text-transform: uppercase;
      }
      .geo-timer-wrap { width: 100%; height: 8px; background: rgba(255,255,255,0.12); border-radius: 99px; overflow: hidden; }
      .geo-timer-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #22c55e, #00d4ff); transition: width 0.1s linear; }
      .geo-timer-fill.low { background: linear-gradient(90deg, #ef4444, #f97316); }

      /* CARTE QUESTION / DRAPEAU */
      .geo-stage-card {
        display: flex; flex-direction: column; align-items: center; gap: 10px;
        padding: 14px; border-radius: 15px; text-align: center;
        background: radial-gradient(circle at top, rgba(0, 212, 255, 0.12), rgba(8, 12, 24, 0.94));
        border: 1.5px solid rgba(255,255,255,0.14);
      }
      .geo-q-label { font-size: 0.82rem; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.9px; }
      .geo-q-main { font-size: 1.65rem; font-weight: 900; color: #f8fafc; line-height: 1.2; }
      .geo-flag-frame {
        padding: 7px; border-radius: 13px; background: rgba(255,255,255,0.06);
        border: 2px solid rgba(255,255,255,0.2); box-shadow: 0 10px 26px rgba(0,0,0,0.46);
      }
      .geo-flag-img { display: block; width: 230px; max-width: 72vw; height: 148px; object-fit: cover; border-radius: 7px; }
      .geo-flag-mini {
        width: 42px; height: 28px; object-fit: cover; border-radius: 5px;
        border: 1px solid rgba(255,255,255,0.25); vertical-align: middle;
      }

      /* === CARTE DU MONDE INTERACTIVE SVG === */
      .geo-map-shell {
        position: relative; width: 100%; border-radius: 14px; overflow: hidden;
        background: #061022; border: 1.5px solid rgba(0, 212, 255, 0.35);
        box-shadow: 0 10px 30px rgba(0,0,0,0.45);
      }
      .geo-map-tools {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;
        padding: 7px 10px; background: rgba(8, 14, 28, 0.95);
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }
      .geo-map-btn {
        font-size: 0.72rem; font-weight: 800; padding: 4px 9px; border-radius: 7px;
        background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.16);
        color: #e2e8f0; cursor: pointer;
      }
      .geo-map-btn:hover { border-color: #00d4ff; color: #fff; background: rgba(0,212,255,0.18); }

      .geo-map-svg {
        display: block; width: 100%; height: 420px; max-height: 55vh;
        cursor: grab; touch-action: none; user-select: none;
        background: radial-gradient(circle at center, #0c2240 0%, #050d1d 100%);
      }
      .geo-map-svg.dragging { cursor: grabbing; }
      .geo-map-svg.clickable { cursor: crosshair; }

      .geo-sphere { fill: #0a1b33; stroke: rgba(56, 189, 248, 0.28); stroke-width: 1; }
      .geo-land {
        fill: #26364d; stroke: #0f172a; stroke-width: 0.55; vector-effect: non-scaling-stroke;
        transition: fill 0.12s;
      }
      .geo-map-svg.clickable .geo-land[data-iso]:hover { fill: #38bdf8; }
      .geo-land.highlight-target   { fill: #fb5607 !important; stroke: #fef08a; stroke-width: 1.5; }
      .geo-land.picked-mine        { fill: #00d4ff !important; stroke: #ffffff; stroke-width: 1.4; }
      .geo-land.reveal-correct     { fill: #22c55e !important; stroke: #dcfce7; stroke-width: 1.6; }
      .geo-land.reveal-wrong       { fill: #ef4444 !important; stroke: #fecaca; stroke-width: 1.5; }
      .geo-land.reveal-other-wrong { fill: #be123c !important; stroke: #fda4af; stroke-width: 1.2; }

      .geo-pin {
        fill: #475569; stroke: #e2e8f0; stroke-width: 1; vector-effect: non-scaling-stroke;
        cursor: pointer; transition: fill 0.12s;
      }
      .geo-map-svg.clickable .geo-pin:hover { fill: #38bdf8; }
      .geo-pin.highlight-target   { fill: #fb5607 !important; stroke: #fef08a; stroke-width: 1.8; }
      .geo-pin.picked-mine        { fill: #00d4ff !important; stroke: #ffffff; stroke-width: 1.8; }
      .geo-pin.reveal-correct     { fill: #22c55e !important; stroke: #ffffff; stroke-width: 2; }
      .geo-pin.reveal-wrong       { fill: #ef4444 !important; stroke: #ffffff; stroke-width: 1.8; }
      .geo-pin.reveal-other-wrong { fill: #fb7185 !important; stroke: #ffffff; stroke-width: 1.6; }

      .geo-guess-line {
        fill: none; stroke-width: 2; stroke-dasharray: 6 4; opacity: 0.85;
        vector-effect: non-scaling-stroke; pointer-events: none;
      }
      .geo-player-marker { pointer-events: none; }

      .geo-radar-ring {
        fill: none; stroke: #ffb703; stroke-width: 2.2; vector-effect: non-scaling-stroke;
        pointer-events: none; animation: geoRadar 1.3s ease-out infinite;
      }
      .geo-radar-ring.ok { stroke: #4ade80; }
      @keyframes geoRadar {
        0%   { opacity: 0.95; stroke-width: 2.8; }
        100% { opacity: 0.15; stroke-width: 0.6; }
      }

      /* QCM + VOTES DES JOUEURS SUR CHAQUE BOUTON AU REVEAL */
      .geo-choices { display: grid; grid-template-columns: repeat(2, 1fr); gap: 9px; max-width: 640px; width: 100%; margin: 0 auto; }
      @media (max-width: 560px) { .geo-choices { grid-template-columns: 1fr; } }
      .geo-choice-btn {
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
        padding: 13px 15px; border-radius: 12px;
        background: rgba(12, 16, 30, 0.95); border: 2px solid rgba(255,255,255,0.16);
        color: #f8fafc; font-weight: 800; font-size: 0.96rem; cursor: pointer; transition: 0.13s;
      }
      .geo-choice-btn:hover:not(:disabled) { border-color: #22c55e; transform: translateY(-2px); }
      .geo-choice-btn.picked  { border-color: #00d4ff; background: rgba(0, 212, 255, 0.2); }
      .geo-choice-btn.correct { border-color: #22c55e; background: rgba(34, 197, 94, 0.28); box-shadow: 0 0 18px rgba(34, 197, 94, 0.35); }
      .geo-choice-btn.wrong   { border-color: #ef4444; background: rgba(239, 68, 68, 0.22); opacity: 0.92; }
      .geo-choice-voters {
        display: flex; flex-wrap: wrap; gap: 4px; justify-content: center;
      }
      .geo-voter-tag {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 99px;
        font-size: 0.7rem; font-weight: 800;
        background: rgba(6, 10, 20, 0.88); border: 1px solid rgba(255,255,255,0.22); color: #f8fafc;
      }

      /* JETPUNK */
      .geo-jp-form {
        display: flex; gap: 9px; flex-wrap: wrap; max-width: 580px; width: 100%; margin: 0 auto;
        padding: 10px 12px; border-radius: 13px;
        background: rgba(0, 212, 255, 0.08); border: 1.5px solid #00d4ff;
      }
      .geo-jp-form input { flex: 1; min-width: 200px; font-size: 1.04rem; font-weight: 800; }
      .geo-jp-locked {
        max-width: 580px; width: 100%; margin: 0 auto; padding: 11px 14px; border-radius: 12px;
        text-align: center; font-weight: 900; font-size: 0.95rem;
      }
      .geo-jp-locked.ok { background: rgba(34, 197, 94, 0.2); border: 1.5px solid #22c55e; color: #86efac; }
      .geo-jp-locked.ko { background: rgba(239, 68, 68, 0.18); border: 1.5px solid #ef4444; color: #fca5a5; }
      .geo-jp-locked.wait { background: rgba(0, 212, 255, 0.14); border: 1.5px solid #00d4ff; color: #e0f2fe; }
      .geo-jp-shake { animation: geoShake 0.28s; }
      @keyframes geoShake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }

      /* DÉCOMPTE 3-2-1 ENTRE LES QUESTIONS */
      .geo-cd-card {
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
        padding: 46px 20px; text-align: center; border-radius: 16px;
        background: radial-gradient(circle at center, rgba(0, 212, 255, 0.16), rgba(8, 12, 24, 0.96));
        border: 2px solid rgba(0, 212, 255, 0.45);
      }
      .geo-cd-label { font-size: 1rem; font-weight: 900; letter-spacing: 2px; color: #ffb703; text-transform: uppercase; }
      .geo-cd-num {
        font-size: 6rem; font-weight: 900; line-height: 1; color: #00d4ff;
        text-shadow: 0 0 34px rgba(0, 212, 255, 0.8), 0 4px 16px #000;
        animation: geoCdPop 0.35s ease-out;
      }
      @keyframes geoCdPop {
        from { transform: scale(1.45); opacity: 0.35; }
        to   { transform: scale(1); opacity: 1; }
      }

      /* RÉVÉLATION & MUR DE LA HONTE UNIVERSEL */
      .geo-reveal-card {
        display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center;
        padding: 12px 16px; border-radius: 12px;
        background: rgba(34, 197, 94, 0.12); border: 1.5px solid #22c55e; font-size: 0.95rem;
      }
      .geo-funfact { font-size: 0.84rem; color: #cbd5e1; max-width: 640px; line-height: 1.35; }
      .geo-answers-recap {
        display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; width: 100%;
        padding-top: 7px; border-top: 1px solid rgba(255,255,255,0.12);
      }
      .geo-guess-pill {
        display: inline-flex; align-items: center; flex-wrap: wrap; gap: 6px; padding: 4px 10px; border-radius: 99px;
        font-size: 0.78rem; font-weight: 700;
        background: rgba(8, 12, 24, 0.85); border: 1px solid rgba(255,255,255,0.16); color: #e2e8f0;
      }
      .geo-guess-pill.ok    { border-color: #22c55e; background: rgba(34, 197, 94, 0.16); color: #bbf7d0; }
      .geo-guess-pill.miss  { border-color: #ef4444; background: rgba(239, 68, 68, 0.16); color: #fecaca; }
      .geo-guess-pill.shame { border-color: #f97316; background: rgba(249, 115, 22, 0.24); color: #fed7aa; }

      .geo-players-bar { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
      .geo-p-chip {
        display: inline-flex; align-items: center; gap: 7px; padding: 5px 10px; border-radius: 99px;
        background: rgba(255,255,255,0.05); border: 1.5px solid rgba(255,255,255,0.14);
        font-size: 0.8rem; font-weight: 800;
      }
      .geo-p-chip.answered { border-color: #00d4ff; background: rgba(0, 212, 255, 0.16); color: #e0f2fe; }
      .geo-p-chip.right    { border-color: #22c55e; background: rgba(34, 197, 94, 0.24); color: #ffffff; }
      .geo-p-chip.miss     { border-color: #ef4444; background: rgba(239, 68, 68, 0.18); color: #fca5a5; }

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
        display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
        padding: 6px 10px; border-radius: 8px; background: rgba(255,255,255,0.04); font-size: 0.84rem;
      }
    </style>
    <div id="geo-root"></div>
  `;

  const root = container.querySelector("#geo-root");

  async function loadAllData() {
    sheetStatus = "Chargement Atlas 196 pays + Quiz Géo + Culture France + Carte interactive...";
    render();

    const fetchText = async (url) => {
      const sep = url.includes("?") ? "&" : "?";
      let res = await fetch(`${url}${sep}t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    };

    const [paysRes, cultRes, mapRes] = await Promise.allSettled([
      fetchText(GEO_PAYS_CSV_URL).then(parseGeoPaysCSV),
      fetchText(GEO_CULTURE_CSV_URL).then(parseCultureCSV),
      ensureWorldMapData()
    ]);

    if (paysRes.status === "fulfilled" && paysRes.value.length >= 8) {
      countriesPool = paysRes.value;
      countryByIso = new Map(countriesPool.map((c) => [c.iso, c]));
    }
    if (cultRes.status === "fulfilled") {
      const allCult = cultRes.value;
      cultureGeoPool = allCult.filter((q) => !isFranceCultureCat(q.cat));
      cultureFrancePool = allCult.filter((q) => isFranceCultureCat(q.cat));

      cultureGeoCategories = [...new Set(cultureGeoPool.map((q) => q.cat))].sort((a, b) => a.localeCompare(b, "fr"));
      cultureFranceCategories = [...new Set(cultureFrancePool.map((q) => q.cat))].sort((a, b) => a.localeCompare(b, "fr"));

      if (!cultureCatsInitialized) {
        selectedGeoCats = new Set(cultureGeoCategories);
        selectedFranceCats = new Set(cultureFranceCategories);
        cultureCatsInitialized = true;
      } else {
        selectedGeoCats = new Set([...selectedGeoCats].filter((c) => cultureGeoCategories.includes(c)));
        if (selectedGeoCats.size === 0) selectedGeoCats = new Set(cultureGeoCategories);
        selectedFranceCats = new Set([...selectedFranceCats].filter((c) => cultureFranceCategories.includes(c)));
        if (selectedFranceCats.size === 0) selectedFranceCats = new Set(cultureFranceCategories);
      }
    }
    worldMapReady = mapRes.status === "fulfilled";

    sheetStatus = `✅ ${countriesPool.length} pays • 🌍 ${cultureGeoPool.length} Quiz Géo • 🇫🇷 ${cultureFrancePool.length} Culture France • ${worldMapReady ? "🗺️ Carte prête" : "⚠️ Carte hors-ligne"}`;
    render();
  }

  // --- WIDGET CARTE DU MONDE INTERACTIVE (ZOOM, DRAG, CLIC, MICRO-ÉTATS, RADAR MULTIJOUEUR) ---
  function mountInteractiveMap(hostEl, { q, isReveal, myAns, allAnswers, roster, canClick, initialContinent, onPickIso }) {
    if (!cachedWorldMap) {
      hostEl.innerHTML = `<div style="padding:28px;text-align:center;color:#94a3b8;">🗺️ Chargement de la carte du monde...</div>`;
      ensureWorldMapData().then(() => { worldMapReady = true; renderedQuestionKey = null; render(); }).catch(() => {
        hostEl.innerHTML = `<div style="padding:24px;text-align:center;color:#ef4444;">Impossible de charger le fond de carte vectoriel.</div>`;
      });
      return;
    }

    const { projection, sphereD, paths, polyIsos, tinyIsos } = cachedWorldMap;
    const BASE_W = 960, BASE_H = 500;

    function viewBoxFor(lon, lat, zoom) {
      const z = Math.max(1, Math.min(10, zoom));
      const w = BASE_W / z;
      const h = BASE_H / z;
      const pt = projection([lon, lat]) || [BASE_W / 2, BASE_H / 2];
      const x = Math.max(0, Math.min(BASE_W - w, pt[0] - w / 2));
      const y = Math.max(0, Math.min(BASE_H - h, pt[1] - h / 2));
      return { x, y, w, h };
    }

    const targetPt = projection([q.lon || 0, q.lat || 0]) || [BASE_W / 2, BASE_H / 2];

    const playerMarkers = [];
    const wrongPickedIsos = new Set();

    if (isReveal && q.qType === "map_click") {
      const sameIsoCount = new Map();
      Object.values(roster || {}).forEach((p) => {
        const a = allAnswers?.[p.id];
        if (!a || !a.iso) return;
        const clickedC = countryByIso.get(a.iso);
        const lon = typeof a.clickLon === "number" ? a.clickLon : (clickedC?.lon ?? null);
        const lat = typeof a.clickLat === "number" ? a.clickLat : (clickedC?.lat ?? null);
        if (lon === null || lat === null) return;
        const pt = projection([lon, lat]);
        if (!pt) return;

        if (!a.correct) wrongPickedIsos.add(a.iso);

        const idxInCountry = sameIsoCount.get(a.iso) || 0;
        sameIsoCount.set(a.iso, idxInCountry + 1);

        const km = a.correct ? 0 : haversineKm(lat, lon, q.lat, q.lon);
        playerMarkers.push({
          id: p.id,
          name: p.name,
          color: p.color || "#00d4ff",
          correct: Boolean(a.correct),
          pt,
          km,
          stackIdx: idxInCountry
        });
      });
    }

    let vb;
    if (isReveal && q.qType === "map_click" && playerMarkers.length > 0) {
      const pts = [targetPt, ...playerMarkers.map((m) => m.pt)];
      let minX = Math.min(...pts.map((p) => p[0]));
      let maxX = Math.max(...pts.map((p) => p[0]));
      let minY = Math.min(...pts.map((p) => p[1]));
      let maxY = Math.max(...pts.map((p) => p[1]));

      const spanW = Math.max(maxX - minX, BASE_W / 3.4);
      const spanH = Math.max(maxY - minY, BASE_H / 3.4);
      let w = spanW * 1.42;
      let h = spanH * 1.48;
      if (w / h > BASE_W / BASE_H) h = w * (BASE_H / BASE_W);
      else w = h * (BASE_W / BASE_H);

      w = Math.min(BASE_W, w);
      h = w * (BASE_H / BASE_W);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const x = Math.max(0, Math.min(BASE_W - w, cx - w / 2));
      const y = Math.max(0, Math.min(BASE_H - h, cy - h / 2));
      vb = { x, y, w, h };
    } else if (isReveal && typeof q.lon === "number") {
      vb = viewBoxFor(q.lon, q.lat, 3.3);
    } else if (preservedViewBox && q.qType === "map_click" && myAns) {
      vb = { ...preservedViewBox };
    } else if (q.qType === "map_name") {
      const cView = CONTINENT_VIEWS[q.continent] || CONTINENT_VIEWS.Monde;
      const isTiny = !polyIsos.has(q.iso) || tinyIsos.has(q.iso);
      vb = isTiny
        ? viewBoxFor(q.lon, q.lat, 3.8)
        : viewBoxFor(cView.lon, cView.lat, cView.zoom);
    } else if (initialContinent && CONTINENT_VIEWS[initialContinent]) {
      const cv = CONTINENT_VIEWS[initialContinent];
      vb = viewBoxFor(cv.lon, cv.lat, cv.zoom);
    } else {
      vb = { x: 0, y: 0, w: BASE_W, h: BASE_H };
    }

    const myPickedIso = myAns?.iso || "";
    const clsForIso = (iso) => {
      if (!iso) return "";
      if (isReveal) {
        if (iso === q.iso) return "reveal-correct";
        if (myPickedIso && iso === myPickedIso && myPickedIso !== q.iso) return "reveal-wrong";
        if (wrongPickedIsos.has(iso)) return "reveal-other-wrong";
        return "";
      }
      if (q.qType === "map_name" && iso === q.iso) return "highlight-target";
      if (q.qType === "map_click" && myPickedIso && iso === myPickedIso) return "picked-mine";
      return "";
    };

    const pinCountries = countriesPool.filter((c) => !polyIsos.has(c.iso) || tinyIsos.has(c.iso));
    const showPins = q.qType === "map_click" || isReveal || pinCountries.some((c) => c.iso === q.iso);
    const showRadar = Boolean(targetPt && (isReveal || q.qType === "map_name"));

    hostEl.innerHTML = `
      <div class="geo-map-shell">
        <div class="geo-map-tools">
          <div class="geo-row" style="gap:5px;">
            <button type="button" class="geo-map-btn" data-zoom="in">➕ Zoom</button>
            <button type="button" class="geo-map-btn" data-zoom="out">➖ Dézoom</button>
            <button type="button" class="geo-map-btn" data-jump="Monde">🌍 Monde</button>
          </div>
          <div class="geo-row" style="gap:4px;">
            ${CONTINENT_ORDER.map((cont) => `<button type="button" class="geo-map-btn" data-jump="${cont}">${cont}</button>`).join("")}
          </div>
        </div>
        <svg class="geo-map-svg ${canClick ? "clickable" : ""}" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" preserveAspectRatio="xMidYMid meet">
          <path class="geo-sphere" d="${sphereD}"></path>
          <g class="geo-lands-layer">
            ${paths.map((p) => {
              const c = clsForIso(p.iso);
              return `<path class="geo-land ${c}" ${p.iso ? `data-iso="${p.iso}"` : ""} d="${p.d}"></path>`;
            }).join("")}
          </g>
          ${showPins ? `
            <g class="geo-pins-layer">
              ${pinCountries.map((c) => {
                const pt = projection([c.lon, c.lat]);
                if (!pt) return "";
                const cls = clsForIso(c.iso);
                return `<circle class="geo-pin ${cls}" data-iso="${c.iso}" cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="4"></circle>`;
              }).join("")}
            </g>
          ` : ""}
          ${showRadar ? `
            <circle class="geo-radar-ring ${isReveal ? "ok" : ""}" cx="${targetPt[0].toFixed(1)}" cy="${targetPt[1].toFixed(1)}" r="12"></circle>
          ` : ""}
          ${playerMarkers.length > 0 ? `
            <g class="geo-guess-lines-layer">
              ${playerMarkers.filter((m) => !m.correct).map((m) => `
                <line class="geo-guess-line"
                  x1="${m.pt[0].toFixed(1)}" y1="${m.pt[1].toFixed(1)}"
                  x2="${targetPt[0].toFixed(1)}" y2="${targetPt[1].toFixed(1)}"
                  stroke="${m.color}"></line>
              `).join("")}
            </g>
            <g class="geo-markers-layer">
              ${playerMarkers.map((m) => {
                const shortName = String(m.name || "").slice(0, 14);
                const labelTxt = `${m.correct ? "✓ " : ""}${shortName}`;
                const boxW = Math.max(44, labelTxt.length * 6.8 + 14);
                const oy = -14 - m.stackIdx * 20;
                return `
                  <g class="geo-player-marker" data-x="${m.pt[0].toFixed(2)}" data-y="${m.pt[1].toFixed(2)}">
                    <circle cx="0" cy="0" r="4.8" fill="${m.color}" stroke="#ffffff" stroke-width="1.8"></circle>
                    <g transform="translate(0, ${oy})">
                      <rect x="${(-boxW / 2).toFixed(1)}" y="-11" width="${boxW.toFixed(1)}" height="17" rx="5"
                        fill="rgba(6, 12, 26, 0.92)" stroke="${m.correct ? "#22c55e" : m.color}" stroke-width="1.4"></rect>
                      <text x="0" y="1" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="800" font-family="system-ui, sans-serif">
                        ${ctx.esc(labelTxt)}
                      </text>
                    </g>
                  </g>
                `;
              }).join("")}
            </g>
          ` : ""}
        </svg>
      </div>
    `;

    const svg = hostEl.querySelector(".geo-map-svg");
    const pins = [...svg.querySelectorAll(".geo-pin")];
    const radar = svg.querySelector(".geo-radar-ring");
    const markers = [...svg.querySelectorAll(".geo-player-marker")];

    function applyVB() {
      vb.w = Math.max(BASE_W / 11, Math.min(BASE_W, vb.w));
      vb.h = vb.w * (BASE_H / BASE_W);
      vb.x = Math.max(0, Math.min(BASE_W - vb.w, vb.x));
      vb.y = Math.max(0, Math.min(BASE_H - vb.h, vb.y));
      svg.setAttribute("viewBox", `${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`);
      preservedViewBox = { ...vb };

      const zoomFactor = BASE_W / vb.w;
      const pinR = Math.max(1.3, 4.2 / Math.pow(zoomFactor, 0.72));
      pins.forEach((el) => el.setAttribute("r", pinR.toFixed(2)));
      if (radar) radar.setAttribute("r", Math.max(4, 14 / Math.pow(zoomFactor, 0.72)).toFixed(2));

      const invScale = vb.w / BASE_W;
      markers.forEach((el) => {
        el.setAttribute("transform", `translate(${el.dataset.x}, ${el.dataset.y}) scale(${invScale.toFixed(4)})`);
      });
    }
    applyVB();

    function clientToSvgPt(clientX, clientY) {
      try {
        const pt = svg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const ctm = svg.getScreenCTM();
        if (ctm) {
          const p = pt.matrixTransform(ctm.inverse());
          return [p.x, p.y];
        }
      } catch {}
      const rect = svg.getBoundingClientRect();
      return [
        vb.x + ((clientX - rect.left) / Math.max(1, rect.width)) * vb.w,
        vb.y + ((clientY - rect.top) / Math.max(1, rect.height)) * vb.h
      ];
    }

    function zoomAt(factor, clientX = null, clientY = null) {
      const rect = svg.getBoundingClientRect();
      const fx = clientX !== null ? (clientX - rect.left) / Math.max(1, rect.width) : 0.5;
      const fy = clientY !== null ? (clientY - rect.top) / Math.max(1, rect.height) : 0.5;
      const anchorX = vb.x + fx * vb.w;
      const anchorY = vb.y + fy * vb.h;
      vb.w *= factor;
      vb.h = vb.w * (BASE_H / BASE_W);
      vb.x = anchorX - fx * vb.w;
      vb.y = anchorY - fy * vb.h;
      applyVB();
    }

    hostEl.querySelectorAll("[data-zoom]").forEach((btn) => {
      btn.addEventListener("click", () => zoomAt(btn.dataset.zoom === "in" ? 0.68 : 1.45));
    });
    hostEl.querySelectorAll("[data-jump]").forEach((btn) => {
      const preset = CONTINENT_VIEWS[btn.dataset.jump];
      if (!preset) return;
      btn.addEventListener("click", () => {
        vb = preset.zoom <= 1 ? { x: 0, y: 0, w: BASE_W, h: BASE_H } : viewBoxFor(preset.lon, preset.lat, preset.zoom);
        applyVB();
      });
    });

    svg.addEventListener("wheel", (e) => {
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 0.8 : 1.25, e.clientX, e.clientY);
    }, { passive: false });

    let dragging = false, moved = false;
    let startClientX = 0, startClientY = 0, startVbX = 0, startVbY = 0;
    let downIso = "";

    svg.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const hitEl = e.target.closest("[data-iso]");
      downIso = hitEl ? hitEl.dataset.iso : "";
      dragging = true;
      moved = false;
      startClientX = e.clientX;
      startClientY = e.clientY;
      startVbX = vb.x;
      startVbY = vb.y;
      try { svg.setPointerCapture(e.pointerId); } catch {}
    });

    svg.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startClientX;
      const dy = e.clientY - startClientY;
      if (Math.hypot(dx, dy) > 7) {
        moved = true;
        svg.classList.add("dragging");
      }
      if (moved) {
        const rect = svg.getBoundingClientRect();
        vb.x = startVbX - (dx / Math.max(1, rect.width)) * vb.w;
        vb.y = startVbY - (dy / Math.max(1, rect.height)) * vb.h;
        applyVB();
      }
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      svg.classList.remove("dragging");
      try { svg.releasePointerCapture(e.pointerId); } catch {}
      if (!moved && canClick && downIso && onPickIso) {
        let clickLon = null, clickLat = null;
        if (typeof projection.invert === "function") {
          const inv = projection.invert(clientToSvgPt(e.clientX, e.clientY));
          if (inv && Number.isFinite(inv[0]) && Number.isFinite(inv[1])) {
            clickLon = Math.round(inv[0] * 100) / 100;
            clickLat = Math.round(inv[1] * 100) / 100;
          }
        }
        onPickIso(downIso, clickLat, clickLon);
      }
    };
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);
  }

  // --- GÉNÉRATION DES QUESTIONS (À LA CARTE) ---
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

  function makeCountryQuestion(c, qType, inputMode) {
    const askCapital = qType === "capitals";
    const answer = askCapital ? c.capital : c.country;
    const accepted = askCapital ? [c.capital, ...c.capitalAliases] : [c.country, ...c.countryAliases];
    const needsChoices = qType !== "map_click" && inputMode === "qcm";
    const choices = needsChoices ? pickDistractors(c, askCapital ? "capital" : "country") : [];
    const answerIdx = choices.findIndex((x) => normalizeStr(x) === normalizeStr(answer));
    return {
      qType,
      iso: c.iso,
      country: c.country,
      capital: c.capital,
      continent: c.continent,
      diff: c.diff,
      lat: c.lat,
      lon: c.lon,
      answer,
      accepted,
      choices,
      answerIdx: answerIdx >= 0 ? answerIdx : 0,
      funFact: ""
    };
  }

  function makeCultureQuestion(cq, inputMode, qType) {
    let choices = inputMode === "qcm" ? shuffle(cq.choices) : [];
    let answerIdx = choices.findIndex((x) => normalizeStr(x) === normalizeStr(cq.answer));
    if (inputMode === "qcm" && answerIdx < 0 && choices.length > 0) {
      choices[0] = cq.answer;
      choices = shuffle(choices);
      answerIdx = choices.findIndex((x) => normalizeStr(x) === normalizeStr(cq.answer));
    }
    return {
      qType,
      cat: cq.cat,
      question: cq.question,
      iso: cq.iso || "",
      country: "",
      capital: "",
      continent: cq.cat,
      diff: cq.diff,
      answer: cq.answer,
      accepted: [cq.answer, ...cq.aliases],
      choices,
      answerIdx: answerIdx >= 0 ? answerIdx : 0,
      funFact: cq.funFact || ""
    };
  }

  function buildQuestions(modesArr, inputMode, count) {
    const activeModes = modesArr.filter((m) => BASE_MODE_IDS.includes(m));
    if (activeModes.length === 0) return [];

    const countryModes = activeModes.filter((m) => m !== "culture_geo" && m !== "culture_france");
    const hasGeo = activeModes.includes("culture_geo");
    const hasFrance = activeModes.includes("culture_france");

    const cPool = countryModes.length > 0 ? shuffle(getFilteredCountries()) : [];
    const geoQPool = hasGeo ? shuffle(getFilteredCultureGeo()) : [];
    const frQPool = hasFrance ? shuffle(getFilteredCultureFrance()) : [];

    const out = [];
    let ci = 0, gi = 0, fi = 0;
    let cycle = [];

    const pickFromSlot = (slot, idx) => {
      if (slot === "culture_geo" && gi < geoQPool.length) {
        return makeCultureQuestion(geoQPool[gi++], inputMode, "culture_geo");
      }
      if (slot === "culture_france" && fi < frQPool.length) {
        return makeCultureQuestion(frQPool[fi++], inputMode, "culture_france");
      }
      if (slot !== "culture_geo" && slot !== "culture_france" && ci < cPool.length) {
        return makeCountryQuestion(cPool[ci++], slot, inputMode);
      }
      // Fallback si le pool de ce slot est épuisé
      if (ci < cPool.length && countryModes.length > 0) {
        return makeCountryQuestion(cPool[ci++], countryModes[idx % countryModes.length], inputMode);
      }
      if (hasGeo && gi < geoQPool.length) {
        return makeCultureQuestion(geoQPool[gi++], inputMode, "culture_geo");
      }
      if (hasFrance && fi < frQPool.length) {
        return makeCultureQuestion(frQPool[fi++], inputMode, "culture_france");
      }
      return null;
    };

    for (let i = 0; i < count; i++) {
      if (cycle.length === 0) cycle = shuffle(activeModes);
      const q = pickFromSlot(cycle.shift(), i);
      if (!q) break;
      out.push(q);
    }
    return out;
  }

  async function startGame() {
    if (!ctx.isHost()) return;
    const modesArr = BASE_MODE_IDS.filter((id) => selectedModes.has(id));
    const questions = buildQuestions(modesArr, cfgInput, cfgCount);
    if (questions.length < 1) {
      alert("Aucune question disponible avec ces filtres !");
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

    const singleCont = selectedContinents.size === 1 ? [...selectedContinents][0] : "";
    const now = serverNow();
    lastAutoKey = null;
    lastCdShown = null;
    renderedQuestionKey = null;
    preservedViewBox = null;
    jpTrackedQKey = null;
    localJpAttempts = [];
    clearTimeout(autoTimer);
    clearTimeout(jpDraftTimer);

    await ctx.setData("", {
      matchId: now,
      phase: "question",
      mode: isGrandMixSelected() ? "mix" : modesArr[0],
      modes: modesArr,
      modeLabel: formatModesLabel(modesArr),
      inputMode: cfgInput,
      timeSec: cfgTimeSec,
      singleContinent: singleCont,
      diffsLabel: DIFF_ORDER.filter((d) => selectedDiffs.has(d)).join("/"),
      roster,
      scores,
      questions,
      qIndex: 0,
      qStartedAt: now,
      qEndsAt: now + cfgTimeSec * 1000,
      nextAt: 0,
      answers: null,
      drafts: null
    });
  }

  async function submitMyAnswer({ choice = -1, text = "", iso = "", clickLat = null, clickLon = null, isCorrect = false, passed = false }) {
    if (!latestState || latestState.phase !== "question") return;
    const qIdx = latestState.qIndex || 0;
    if (latestState.answers?.[qIdx]?.[ctx.myId]) return;

    clearTimeout(jpDraftTimer);
    const q = (latestState.questions || [])[qIdx];
    const now = serverNow();
    const totalMs = (latestState.timeSec || 18) * 1000;
    const remMs = Math.max(0, (latestState.qEndsAt || now) - now);
    const speedRatio = Math.max(0, Math.min(1, remMs / Math.max(1000, totalMs)));

    if (q?.qType !== "map_click" && latestState.inputMode === "jetpunk") {
      if (isCorrect) fx.ok();
      else fx.ko();
    } else {
      fx.click();
    }

    const payload = {
      choice,
      iso: iso || "",
      text: String(text || "").trim().slice(0, 48),
      correct: Boolean(isCorrect),
      passed: Boolean(passed),
      speedRatio: Math.round(speedRatio * 100) / 100,
      ts: now
    };
    if (localJpAttempts.length > 0) {
      payload.attempts = localJpAttempts.slice(-3);
    }
    if (typeof clickLat === "number" && typeof clickLon === "number") {
      payload.clickLat = clickLat;
      payload.clickLon = clickLon;
    }

    await ctx.setData(`answers/${qIdx}/${ctx.myId}`, payload);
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

    const diffMult = (DIFF_META[q?.diff]?.mult) || 1.0;
    const inputMult = (q?.qType !== "map_click" && latestState.inputMode === "jetpunk") ? JETPUNK_MULT : 1.0;

    Object.keys(roster).forEach((pid) => {
      const cur = prevScores[pid] || { pts: 0, correct: 0, streak: 0, bestStreak: 0 };
      const a = qAns[pid];
      if (a && a.correct) {
        const newStreak = (cur.streak || 0) + 1;
        const rawBase = 100;
        const rawSpeed = Math.round((a.speedRatio || 0) * 30);
        const rawStreak = Math.min(30, Math.max(0, newStreak - 1) * 10);
        const gain = Math.round((rawBase + rawSpeed + rawStreak) * diffMult * inputMult);

        nextScores[pid] = {
          pts: (cur.pts || 0) + gain,
          correct: (cur.correct || 0) + 1,
          streak: newStreak,
          bestStreak: Math.max(cur.bestStreak || 0, newStreak),
          lastGain: gain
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

    await ctx.updateData("", { phase: "reveal", scores: nextScores, nextAt: 0, revealAt: serverNow() });
  }

  async function triggerNextFromReveal() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "reveal") return;
    clearTimeout(autoTimer);

    const questions = latestState.questions || [];
    const nextIdx = (latestState.qIndex || 0) + 1;
    preservedViewBox = null;

    if (nextIdx >= questions.length) {
      await ctx.updateData("", { phase: "ended", nextAt: 0 });
      publishFinalScores(latestState);
      return;
    }

    lastCdShown = null;
    await ctx.updateData("", {
      phase: "countdown",
      nextAt: serverNow() + 3050
    });
  }

  async function launchNextQuestionAfterCountdown() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "countdown") return;
    const questions = latestState.questions || [];
    const nextIdx = (latestState.qIndex || 0) + 1;
    preservedViewBox = null;

    if (nextIdx < questions.length) {
      const now = serverNow();
      await ctx.updateData("", {
        phase: "question",
        qIndex: nextIdx,
        qStartedAt: now,
        qEndsAt: now + (latestState.timeSec || 18) * 1000,
        nextAt: 0
      });
    } else {
      await ctx.updateData("", { phase: "ended", nextAt: 0 });
      publishFinalScores(latestState);
    }
  }

  function publishFinalScores(st) {
    if (!ctx.isHost() || !st?.matchId || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const roster = st.roster || {};
    const scores = st.scores || {};
    const totalQ = (st.questions || []).length || 1;
    const modeLabel = st.modeLabel || formatModesLabel(st.modes || [st.mode || "mix"]);

    const ranked = Object.values(roster).map((p) => {
      const s = scores[p.id] || { pts: 0, correct: 0, bestStreak: 0 };
      const pts = s.pts || 0;
      const rating = Math.round((pts / totalQ) * 10);
      return {
        ...p,
        pts,
        rating,
        correct: s.correct || 0,
        bestStreak: s.bestStreak || 0,
        acc: Math.round(((s.correct || 0) / totalQ) * 100)
      };
    }).sort((a, b) => b.pts - a.pts);

    if (ranked.length === 0) return;

    if (ctx.saveRecord) {
      ranked.forEach((r) => {
        const cleanKey = r.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 24) || r.id;
        const prev = allRecords[cleanKey];
        const prevRating = prev ? getRecordRating(prev) : -1;
        if (!prev || r.rating >= prevRating) {
          ctx.saveRecord("geographie", cleanKey, {
            name: r.name,
            color: r.color,
            pts: r.pts,
            rating: r.rating,
            correct: r.correct,
            total: totalQ,
            acc: r.acc,
            modeLabel,
            diffsLabel: st.diffsLabel || "Mix",
            scoreLabel: `${r.rating} pts/10Q (${r.correct}/${totalQ})`,
            sortValue: r.rating,
            ts: Date.now()
          });
        }
      });
    }

    const topPts = ranked[0].pts;
    ctx.publishScore?.(st.matchId, ranked.map((r) => ({
      name: r.name,
      color: r.color,
      pts: r.rating,
      best: r.rating,
      wins: r.pts === topPts && topPts > 0 ? 1 : 0,
      games: 1
    })), {
      title: `🌍 ${ranked[0].name} — ${modeLabel}`,
      scoreLabel: `${ranked[0].rating} pts/10Q (${ranked[0].acc}%)`,
      detail: `${st.diffsLabel || ""} • ` + ranked.map((r) => `${r.name}: ${r.rating}`).join(" / "),
      sortValue: ranked[0].rating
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

  // --- MUR DE LA HONTE UNIVERSEL (CARTE, QCM & JETPUNK) ---
  function renderAnswersRecapHTML(state, q, qIdx) {
    const rosterList = Object.values(state.roster || {});
    if (rosterList.length === 0) return "";

    const qAns = state.answers?.[qIdx] || {};
    const qDrafts = state.drafts?.[qIdx] || {};
    const wrongCount = rosterList.filter((p) => !qAns[p.id]?.correct).length;
    const isSoloFailCase = rosterList.length >= 2 && wrongCount === 1;

    // 1. MODE CLIQUE SUR LA CARTE
    if (q.qType === "map_click") {
      const rows = rosterList.map((p) => {
        const a = qAns[p.id];
        if (!a || !a.iso) return { p, status: "timeout", km: Infinity, place: "" };
        if (a.correct) return { p, status: "ok", km: 0, place: q.country };
        const c = countryByIso.get(a.iso);
        const lat = typeof a.clickLat === "number" ? a.clickLat : (c?.lat ?? q.lat);
        const lon = typeof a.clickLon === "number" ? a.clickLon : (c?.lon ?? q.lon);
        const km = haversineKm(lat, lon, q.lat, q.lon);
        return { p, status: "miss", km, place: c?.country || a.text || a.iso.toUpperCase() };
      });

      const wrongRows = rows.filter((r) => r.status === "miss");
      const worstKm = wrongRows.length > 0 ? Math.max(...wrongRows.map((r) => r.km)) : 0;
      const ordered = [
        ...rows.filter((r) => r.status === "ok"),
        ...wrongRows.sort((a, b) => a.km - b.km),
        ...rows.filter((r) => r.status === "timeout")
      ];

      return `
        <div class="geo-answers-recap">
          ${ordered.map((r) => {
            if (r.status === "ok") {
              return `<span class="geo-guess-pill ok">${avatarMarkup(r.p.avatar, r.p.color, 18)} <strong style="color:${r.p.color};">${ctx.esc(r.p.name)}</strong> 🎯 Pile dessus</span>`;
            }
            if (r.status === "timeout") {
              return `<span class="geo-guess-pill ${isSoloFailCase ? "shame" : "miss"}">${avatarMarkup(r.p.avatar, r.p.color, 18)} <strong style="color:${r.p.color};">${ctx.esc(r.p.name)}</strong> ⏱️ Temps écoulé ${isSoloFailCase ? "<span>🤡 Solo fail</span>" : ""}</span>`;
            }
            const isWorst = worstKm >= 1500 && r.km === worstKm;
            return `
              <span class="geo-guess-pill ${isWorst || isSoloFailCase ? "shame" : "miss"}">
                ${avatarMarkup(r.p.avatar, r.p.color, 18)}
                <strong style="color:${r.p.color};">${ctx.esc(r.p.name)}</strong>
                → ${ctx.esc(r.place)} <small>(${r.km.toLocaleString("fr-FR")} km)</small>
                ${isWorst ? `<span>🤡 GPS HS</span>` : (isSoloFailCase ? `<span>🤡 Solo fail</span>` : "")}
              </span>
            `;
          }).join("")}
        </div>
      `;
    }

    // 2. MODE QCM
    if (state.inputMode === "qcm") {
      const rows = rosterList.map((p) => {
        const a = qAns[p.id];
        if (!a || typeof a.choice !== "number" || a.choice < 0) return { p, status: "timeout", text: "" };
        const txt = q.choices?.[a.choice] || a.text || "—";
        return { p, status: a.correct ? "ok" : "miss", text: txt };
      });
      const ordered = [
        ...rows.filter((r) => r.status === "ok"),
        ...rows.filter((r) => r.status === "miss"),
        ...rows.filter((r) => r.status === "timeout")
      ];

      return `
        <div class="geo-answers-recap">
          ${ordered.map((r) => {
            if (r.status === "ok") {
              return `<span class="geo-guess-pill ok">${avatarMarkup(r.p.avatar, r.p.color, 18)} <strong style="color:${r.p.color};">${ctx.esc(r.p.name)}</strong> ✅ ${ctx.esc(r.text)}</span>`;
            }
            if (r.status === "timeout") {
              return `<span class="geo-guess-pill ${isSoloFailCase ? "shame" : "miss"}">${avatarMarkup(r.p.avatar, r.p.color, 18)} <strong style="color:${r.p.color};">${ctx.esc(r.p.name)}</strong> ⏱️ N'a rien répondu ${isSoloFailCase ? "<span>🤡 Solo fail</span>" : ""}</span>`;
            }
            return `
              <span class="geo-guess-pill ${isSoloFailCase ? "shame" : "miss"}">
                ${avatarMarkup(r.p.avatar, r.p.color, 18)}
                <strong style="color:${r.p.color};">${ctx.esc(r.p.name)}</strong>
                ❌ → « ${ctx.esc(r.text)} »
                ${isSoloFailCase ? `<span>🤡 Solo fail</span>` : ""}
              </span>
            `;
          }).join("")}
        </div>
      `;
    }

    // 3. MODE JETPUNK (RÉVÈLE LES RÉPONSES, TENTATIVES RATÉES & BROUILLONS)
    const rows = rosterList.map((p) => {
      const a = qAns[p.id];
      const d = qDrafts[p.id];
      const rawAttempts = [...(a?.attempts || []), ...(d?.attempts || [])];
      const uniqAttempts = [];
      const seen = new Set();
      rawAttempts.forEach((x) => {
        const clean = String(x || "").trim();
        const k = normalizeStr(clean);
        if (clean && !seen.has(k)) {
          seen.add(k);
          uniqAttempts.push(clean);
        }
      });

      const draftText = String(a?.text || d?.draft || "").trim();

      if (a?.correct) {
        return { p, status: "ok", text: a.text || q.answer, attempts: uniqAttempts };
      }
      if (a?.passed) {
        return { p, status: "pass", text: draftText, attempts: uniqAttempts };
      }
      return { p, status: "timeout", text: draftText, attempts: uniqAttempts };
    });

    const ordered = [
      ...rows.filter((r) => r.status === "ok"),
      ...rows.filter((r) => r.status === "pass"),
      ...rows.filter((r) => r.status === "timeout")
    ];

    return `
      <div class="geo-answers-recap">
        ${ordered.map((r) => {
          const triesFmt = r.attempts.map((t) => `« ${ctx.esc(t)} »`).join(", ");
          if (r.status === "ok") {
            const extra = r.attempts.length > 0 ? ` <small style="color:#fde68a;">(après : ${triesFmt})</small>` : "";
            return `<span class="geo-guess-pill ok">${avatarMarkup(r.p.avatar, r.p.color, 18)} <strong style="color:${r.p.color};">${ctx.esc(r.p.name)}</strong> ✅ ${ctx.esc(r.text)}${extra}</span>`;
          }
          const isShame = isSoloFailCase || r.attempts.length >= 2;
          let detail = "";
          if (r.attempts.length > 0) {
            detail = `❌ a tenté : ${triesFmt}`;
            if (r.text && !r.attempts.some((t) => normalizeStr(t) === normalizeStr(r.text))) {
              detail += ` <small>(puis « ${ctx.esc(r.text)} »)</small>`;
            }
          } else if (r.text) {
            detail = r.status === "pass"
              ? `⏭️ a passé sur « ${ctx.esc(r.text)} »`
              : `⏱️ bloquait sur « ${ctx.esc(r.text)} »`;
          } else {
            detail = r.status === "pass" ? "⏭️ a passé (page blanche)" : "⏱️ page blanche";
          }
          return `
            <span class="geo-guess-pill ${isShame ? "shame" : "miss"}">
              ${avatarMarkup(r.p.avatar, r.p.color, 18)}
              <strong style="color:${r.p.color};">${ctx.esc(r.p.name)}</strong>
              ${detail}
              ${isSoloFailCase ? `<span>🤡 Solo fail</span>` : ""}
            </span>
          `;
        }).join("")}
      </div>
    `;
  }

  // --- RENDU ---
  function render() {
    const state = latestState || { phase: "setup" };
    const isHost = ctx.isHost();

    // PHASE 1 : CONFIGURATION
    if (!state.phase || state.phase === "setup") {
      renderedQuestionKey = null;
      const nbPlayers = Object.keys(ctx.getPlayers()).length;
      const availCount = getAvailableQuestionCount();
      const onlyMapClick = selectedModes.size === 1 && selectedModes.has("map_click");
      const grandMixOn = isGrandMixSelected();
      const activeModeList = BASE_MODE_IDS.filter((id) => selectedModes.has(id));

      const hofList = Object.values(allRecords || {})
        .filter((r) => r && (typeof r.rating === "number" || typeof r.pts === "number"))
        .filter((r) => {
          if (hofDiffFilter === "ALL") return true;
          return String(r.diffsLabel || "").includes(hofDiffFilter);
        })
        .sort((a, b) => getRecordRating(b) - getRecordRating(a));

      root.innerHTML = `
        <div class="card geo-box">
          <div class="geo-status">
            <span>${ctx.esc(sheetStatus)}</span>
            <button type="button" id="geo-reload" class="btn-ghost btn-mini">↻ Recharger</button>
          </div>

          ${isHost ? `
            <div class="geo-row" style="justify-content:space-between;">
              <h3 style="color:#22c55e;">🌍 1. Modes à la carte (${selectedModes.size}/${BASE_MODE_IDS.length} actif${selectedModes.size > 1 ? "s" : ""} • ${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""})</h3>
            </div>

            <div class="geo-mode-grid">
              ${BASE_MODE_IDS.map((id) => {
                const m = GAME_MODES[id];
                const on = selectedModes.has(id);
                const extraCls = id === "culture_france" ? "france-btn" : "";
                return `
                  <button type="button" class="geo-mode-btn ${extraCls} ${on ? "active" : ""}" data-mode="${m.id}">
                    <span class="geo-mode-check">${on ? "✓" : "+"}</span>
                    <strong>${m.icon} ${m.label}</strong>
                    <small>${m.desc}</small>
                  </button>
                `;
              }).join("")}
              <button type="button" class="geo-mode-btn mix-btn ${grandMixOn ? "active" : ""}" data-mode="mix">
                <span class="geo-mode-check">${grandMixOn ? "✓" : "ALL"}</span>
                <strong>${GAME_MODES.mix.icon} ${GAME_MODES.mix.label}</strong>
                <small>${GAME_MODES.mix.desc}</small>
              </button>
            </div>

            <div class="geo-opt-grid">
              <div class="geo-opt-card">
                <strong style="font-size:0.84rem;color:#ffb703;">🎯 Style de réponse</strong>
                ${onlyMapClick ? `
                  <div style="font-size:0.8rem;color:#38bdf8;font-weight:700;">🗺️ Clic direct sur la carte du monde interactive (zoom & glisser)</div>
                ` : `
                  <div class="geo-row">
                    <button type="button" class="geo-chip ${cfgInput === "qcm" ? "active" : ""}" style="--cc:#00d4ff;" data-inp="qcm">🎯 QCM (4 choix)</button>
                    <button type="button" class="geo-chip ${cfgInput === "jetpunk" ? "active" : ""}" style="--cc:#ff006e;" data-inp="jetpunk">⌨️ JetPunk (×${JETPUNK_MULT})</button>
                  </div>
                  ${selectedModes.has("map_click") ? `<small style="color:#94a3b8;font-size:0.72rem;">S'applique aux questions hors clic carte.</small>` : ""}
                `}
              </div>

              <div class="geo-opt-card">
                <strong style="font-size:0.84rem;color:#ffb703;">📏 Manche & Chrono</strong>
                <div class="geo-row">
                  ${[10, 15, 20, 30].map((n) => `
                    <button type="button" class="geo-chip ${cfgCount === n ? "active" : ""}" style="--cc:#00d4ff;" data-cnt="${n}">${n} Q</button>
                  `).join("")}
                </div>
                <div class="geo-row">
                  ${[{ s: 12, l: "⚡ 12s" }, { s: 18, l: "⏱️ 18s" }, { s: 30, l: "🧘 30s" }].map((t) => `
                    <button type="button" class="geo-chip ${cfgTimeSec === t.s ? "active" : ""}" style="--cc:#facc15;" data-sec="${t.s}">${t.l}</button>
                  `).join("")}
                </div>
              </div>

              <div class="geo-opt-card">
                <strong style="font-size:0.84rem;color:#ffb703;">🔥 Difficultés & Multiplicateurs</strong>
                <div class="geo-row">
                  ${DIFF_ORDER.map((d) => {
                    const meta = DIFF_META[d];
                    let cnt = 0;
                    if (hasCountryModeSelected()) cnt += countriesPool.filter((c) => c.diff === d && selectedContinents.has(c.continent)).length;
                    if (selectedModes.has("culture_geo")) cnt += cultureGeoPool.filter((q) => q.diff === d && (selectedGeoCats.size === 0 || selectedGeoCats.has(q.cat))).length;
                    if (selectedModes.has("culture_france")) cnt += cultureFrancePool.filter((q) => q.diff === d && (selectedFranceCats.size === 0 || selectedFranceCats.has(q.cat))).length;
                    return `
                      <button type="button" class="geo-chip ${selectedDiffs.has(d) ? "active" : ""}" style="--cc:${meta.color};" data-diff="${d}">
                        ${meta.icon} ${d} ×${meta.mult} (${cnt})
                      </button>
                    `;
                  }).join("")}
                </div>
              </div>

              ${hasCountryModeSelected() ? `
                <div class="geo-opt-card">
                  <strong style="font-size:0.84rem;color:#ffb703;">🗺️ Continents actifs</strong>
                  <div class="geo-row">
                    ${CONTINENT_ORDER.map((cont) => `
                      <button type="button" class="geo-chip ${selectedContinents.has(cont) ? "active" : ""}" style="--cc:#22c55e;" data-cont="${cont}">
                        ${selectedContinents.has(cont) ? "✓" : "+"} ${cont}
                      </button>
                    `).join("")}
                  </div>
                </div>
              ` : ""}

              ${selectedModes.has("culture_geo") && cultureGeoCategories.length > 0 ? `
                <div class="geo-opt-card">
                  <div class="geo-row" style="justify-content:space-between;">
                    <strong style="font-size:0.84rem;color:#ffb703;">🌍 Thèmes Quiz Géo</strong>
                    <button type="button" id="geo-gcat-all" class="geo-map-btn">Tout</button>
                  </div>
                  <div class="geo-row">
                    ${cultureGeoCategories.map((cat) => {
                      const cnt = cultureGeoPool.filter((q) => q.cat === cat && selectedDiffs.has(q.diff)).length;
                      const on = selectedGeoCats.has(cat);
                      return `
                        <button type="button" class="geo-chip ${on ? "active" : ""}" style="--cc:#c084fc;" data-gcat="${ctx.esc(cat)}">
                          ${on ? "✓" : "+"} ${ctx.esc(cat)} (${cnt})
                        </button>
                      `;
                    }).join("")}
                  </div>
                </div>
              ` : ""}

              ${selectedModes.has("culture_france") && cultureFranceCategories.length > 0 ? `
                <div class="geo-opt-card">
                  <div class="geo-row" style="justify-content:space-between;">
                    <strong style="font-size:0.84rem;color:#60a5fa;">🇫🇷 Thèmes Culture France</strong>
                    <button type="button" id="geo-fcat-all" class="geo-map-btn">Tout</button>
                  </div>
                  <div class="geo-row">
                    ${cultureFranceCategories.map((cat) => {
                      const cnt = cultureFrancePool.filter((q) => q.cat === cat && selectedDiffs.has(q.diff)).length;
                      const on = selectedFranceCats.has(cat);
                      const shortLbl = cat.replace(/^France\s*[-–:]\s*/i, "") || cat;
                      return `
                        <button type="button" class="geo-chip ${on ? "active" : ""}" style="--cc:#60a5fa;" data-fcat="${ctx.esc(cat)}">
                          ${on ? "✓" : "+"} ${ctx.esc(shortLbl)} (${cnt})
                        </button>
                      `;
                    }).join("")}
                  </div>
                </div>
              ` : ""}
            </div>

            <div class="geo-scale-note">
              ⚖️ <strong>Classement pondéré :</strong> Facile ×1 · Moyen ×2 · Difficile ×3.5 · Expert ×5.5 (JetPunk ×${JETPUNK_MULT}). Les records All-Time sont normalisés en <strong>indice /10 questions</strong> : un 50 % en Expert écrase un 100 % en Facile.
            </div>

            <button type="button" id="geo-start" class="btn-primary" ${availCount < 1 ? "disabled" : ""}>
              ${availCount < 1
                ? "AUCUNE QUESTION DISPONIBLE AVEC CES FILTRES"
                : `🌍 LANCER : ${formatModesLabel(activeModeList).toUpperCase()} (${Math.min(cfgCount, availCount)} / ${availCount} DISPO)`}
            </button>
          ` : `
            <div style="text-align:center;padding:20px 10px;">
              <div style="font-size:2.6rem;margin-bottom:8px;">🌍</div>
              <h3>En attente de l'hôte...</h3>
              <p class="subtitle">L'hôte compose les modes à la carte, les continents et les difficultés.</p>
            </div>
          `}

          <div class="geo-hof-box">
            <div class="geo-row" style="justify-content:space-between;">
              <strong style="color:#22c55e;font-size:0.94rem;">🏆 Records All-Time (Indice /10 Q)</strong>
              <div class="geo-row" style="gap:4px;">
                <button type="button" class="geo-chip ${hofDiffFilter === "ALL" ? "active" : ""}" style="--cc:#00d4ff;padding:3px 8px;font-size:0.72rem;" data-hof="ALL">Tous</button>
                ${DIFF_ORDER.map((d) => `
                  <button type="button" class="geo-chip ${hofDiffFilter === d ? "active" : ""}" style="--cc:${DIFF_META[d].color};padding:3px 8px;font-size:0.72rem;" data-hof="${d}">${DIFF_META[d].icon} ${d}</button>
                `).join("")}
              </div>
            </div>
            ${hofList.length > 0 ? hofList.slice(0, 10).map((r, i) => {
              const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
              const rating = getRecordRating(r);
              const detailAcc = typeof r.correct === "number" && r.total ? `${r.correct}/${r.total}` : "";
              return `
                <div class="geo-hof-row">
                  <span>
                    ${medal} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong>
                    <small style="color:#94a3b8;">• ${ctx.esc(r.diffsLabel || "Mix")} • ${ctx.esc(r.modeLabel || "")}</small>
                  </span>
                  <strong style="color:#ffb703;">${rating} pts/10Q ${detailAcc ? `<small style="color:#94a3b8;font-weight:700;">(${detailAcc})</small>` : ""}</strong>
                </div>
              `;
            }).join("") : `
              <div style="font-size:0.82rem;color:#94a3b8;">Aucun record dans cette catégorie — inaugure le classement !</div>
            `}
          </div>
        </div>
      `;

      root.querySelector("#geo-reload")?.addEventListener("click", loadAllData);
      root.querySelectorAll("[data-hof]").forEach((b) => b.addEventListener("click", () => {
        hofDiffFilter = b.dataset.hof;
        render();
      }));

      if (isHost) {
        root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
          const m = b.dataset.mode;
          if (m === "mix") {
            selectedModes = new Set(BASE_MODE_IDS);
          } else if (selectedModes.has(m)) {
            if (selectedModes.size > 1) selectedModes.delete(m);
          } else {
            selectedModes.add(m);
          }
          render();
        }));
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
        root.querySelectorAll("[data-gcat]").forEach((b) => b.addEventListener("click", () => {
          const cat = b.dataset.gcat;
          if (selectedGeoCats.has(cat)) { if (selectedGeoCats.size > 1) selectedGeoCats.delete(cat); }
          else selectedGeoCats.add(cat);
          render();
        }));
        root.querySelector("#geo-gcat-all")?.addEventListener("click", () => {
          selectedGeoCats = new Set(cultureGeoCategories);
          render();
        });
        root.querySelectorAll("[data-fcat]").forEach((b) => b.addEventListener("click", () => {
          const cat = b.dataset.fcat;
          if (selectedFranceCats.has(cat)) { if (selectedFranceCats.size > 1) selectedFranceCats.delete(cat); }
          else selectedFranceCats.add(cat);
          render();
        }));
        root.querySelector("#geo-fcat-all")?.addEventListener("click", () => {
          selectedFranceCats = new Set(cultureFranceCategories);
          render();
        });
        root.querySelector("#geo-start")?.addEventListener("click", startGame);
      }
      return;
    }

    const roster = state.roster || {};
    const rosterList = Object.values(roster);
    const questions = state.questions || [];
    const qIdx = state.qIndex || 0;

    // PHASE 2.5 : DÉCOMPTE 3-2-1 AVANT LA PROCHAINE QUESTION
    if (state.phase === "countdown") {
      renderedQuestionKey = null;
      const nextNum = qIdx + 2;
      const nextQ = questions[qIdx + 1];
      const nextMode = nextQ ? (GAME_MODES[nextQ.qType] || GAME_MODES.mix) : GAME_MODES.mix;
      const remSec = Math.max(1, Math.min(3, Math.ceil(((state.nextAt || 0) - serverNow()) / 1000)));

      root.innerHTML = `
        <div class="card geo-box">
          <div class="geo-cd-card">
            <div class="geo-cd-label">QUESTION ${nextNum} / ${questions.length} DANS</div>
            <div id="geo-cd-num" class="geo-cd-num">${remSec}</div>
            <div style="font-size:0.9rem;color:#cbd5e1;font-weight:800;">
              ${nextMode.icon} Prépare-toi : ${ctx.esc(nextMode.label)}
            </div>
          </div>
          <div class="geo-players-bar">${renderPlayersBarHTML(state, qIdx, true)}</div>
        </div>
      `;
      return;
    }

    // PHASE 2 & 3 : QUESTION EN COURS OU RÉVÉLATION
    if (state.phase === "question" || state.phase === "reveal") {
      const q = questions[qIdx];
      if (!q) return;

      const isReveal = state.phase === "reveal";
      const qAns = state.answers?.[qIdx] || {};
      const myAns = qAns[ctx.myId] || null;
      const amInRoster = Boolean(roster[ctx.myId]);
      const diffInfo = DIFF_META[q.diff] || DIFF_META.Facile;
      const isMapQ = q.qType === "map_click" || q.qType === "map_name";
      const isCultQ = isCultureQuestionType(q.qType);

      // Reset du suivi des tentatives JetPunk à chaque nouvelle question
      const trackKey = `${state.matchId}_${qIdx}`;
      if (jpTrackedQKey !== trackKey) {
        jpTrackedQKey = trackKey;
        localJpAttempts = [];
        clearTimeout(jpDraftTimer);
      }

      // Révélation auto quand tous les joueurs connectés ont répondu
      if (isHost && !isReveal) {
        const connected = ctx.getPlayers();
        const activeIds = rosterList.map((p) => p.id).filter((id) => connected[id]);
        const allAnswered = activeIds.length > 0 && activeIds.every((id) => Boolean(qAns[id]));
        if (allAnswered) {
          const k = `rev_${state.matchId}_${qIdx}`;
          if (lastAutoKey !== k) {
            lastAutoKey = k;
            clearTimeout(autoTimer);
            autoTimer = setTimeout(revealCurrentQuestion, 350);
          }
        }
      }

      // Mise à jour chirurgicale sans casser le zoom carte ni le focus clavier
      const qKey = `${state.matchId}_${qIdx}_${state.phase}_${Boolean(myAns)}`;
      if (!isReveal && renderedQuestionKey === qKey) {
        const pBar = root.querySelector("#geo-players-bar");
        if (pBar) pBar.innerHTML = renderPlayersBarHTML(state, qIdx, false);
        return;
      }
      renderedQuestionKey = qKey;

      // Bruitage au reveal
      const revSoundId = `${state.matchId}_${qIdx}`;
      if (isReveal && revealedSoundKey !== revSoundId) {
        revealedSoundKey = revSoundId;
        if (myAns && (q.qType === "map_click" || state.inputMode === "qcm")) {
          if (myAns.correct) fx.ok();
          else fx.ko();
        }
      }

      let stageHTML = "";
      if (q.qType === "map_click") {
        stageHTML = `
          <div class="geo-q-label">🗺️ Clique sur ce pays sur la carte (${ctx.esc(q.continent)})</div>
          <div class="geo-row" style="justify-content:center;gap:12px;">
            <img class="geo-flag-mini" src="${flagUrl(q.iso, 80)}" alt="" onerror="this.style.display='none'" />
            <div class="geo-q-main" style="color:#00d4ff;">${ctx.esc(q.country)}</div>
          </div>
        `;
      } else if (q.qType === "map_name") {
        stageHTML = `
          <div class="geo-q-label">🔍 Quel est le pays illuminé en orange sur la carte ? (${ctx.esc(q.continent)})</div>
        `;
      } else if (q.qType === "flags") {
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
      } else if (q.qType === "reverse_cap") {
        stageHTML = `
          <div class="geo-q-label">🧭 De quel pays cette ville est-elle la capitale ?</div>
          <div class="geo-q-main" style="color:#00d4ff;">${ctx.esc(q.capital)}</div>
          <small style="color:#94a3b8;font-weight:700;">Continent : ${ctx.esc(q.continent)}</small>
        `;
      } else {
        const cultIcon = q.qType === "culture_france" ? "🇫🇷" : "🌍";
        stageHTML = `
          <div class="geo-q-label">${cultIcon} ${ctx.esc(q.cat || "Quiz Géo")}</div>
          ${q.iso ? `<div class="geo-flag-frame"><img class="geo-flag-img" src="${flagUrl(q.iso, 320)}" alt="Drapeau" onerror="this.style.display='none'" /></div>` : ""}
          <div class="geo-q-main" style="font-size:1.32rem;">${ctx.esc(q.question)}</div>
        `;
      }

      let answerZoneHTML = "";
      if (q.qType === "map_click") {
        if (!amInRoster) {
          answerZoneHTML = `<p class="hint" style="text-align:center;">Mode spectateur.</p>`;
        } else if (myAns && !isReveal) {
          answerZoneHTML = `<div class="geo-jp-locked wait">📍 Position verrouillée sur la carte — en attente des autres...</div>`;
        } else if (!isReveal) {
          answerZoneHTML = `<p class="hint" style="text-align:center;">Zoom avec la molette ou les boutons continents, glisse pour bouger, puis <strong>clique sur le pays</strong>.</p>`;
        }
      } else if (state.inputMode === "qcm") {
        answerZoneHTML = `
          <div class="geo-choices">
            ${(q.choices || []).map((ch, idx) => {
              const picked = myAns && myAns.choice === idx;
              const voters = isReveal ? rosterList.filter((p) => qAns[p.id]?.choice === idx) : [];
              let cls = "geo-choice-btn";
              if (isReveal) {
                if (idx === q.answerIdx) cls += " correct";
                else if (picked || voters.length > 0) cls += " wrong";
              } else if (picked) {
                cls += " picked";
              }
              return `
                <button type="button" class="${cls}" data-ch="${idx}" ${(!amInRoster || Boolean(myAns) || isReveal) ? "disabled" : ""}>
                  <span>${ctx.esc(ch)}</span>
                  ${voters.length > 0 ? `
                    <div class="geo-choice-voters">
                      ${voters.map((vp) => `
                        <span class="geo-voter-tag" style="border-color:${vp.color};color:${vp.color};">
                          ${avatarMarkup(vp.avatar, vp.color, 16)} ${ctx.esc(vp.name)}
                        </span>
                      `).join("")}
                    </div>
                  ` : ""}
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
              ${myAns.correct ? `✅ TROUVÉ ! « ${ctx.esc(q.answer)} »` : `⏭️ Passé — réponse révélée dans un instant...`}
            </div>
          `;
        } else if (!isReveal) {
          answerZoneHTML = `
            <form id="geo-jp-form" class="geo-jp-form">
              <input id="geo-type-input" type="text" maxlength="44" placeholder="Tape ta réponse (Entrée pour tenter, validation auto JetPunk)..." autocomplete="off" spellcheck="false" />
              <button type="submit" class="btn-primary" style="padding:10px 16px;">OK</button>
              <button type="button" id="geo-jp-pass" class="btn-ghost" style="padding:10px 14px;">Passer</button>
            </form>
          `;
        }
      }

      let revealHTML = "";
      if (isReveal) {
        const recapHTML = renderAnswersRecapHTML(state, q, qIdx);
        if (isCultQ) {
          revealHTML = `
            <div class="geo-reveal-card">
              <div><strong style="color:#4ade80;font-size:1.08rem;">✅ ${ctx.esc(q.answer)}</strong></div>
              ${q.funFact ? `<div class="geo-funfact">💡 ${ctx.esc(q.funFact)}</div>` : ""}
              ${recapHTML}
            </div>
          `;
        } else {
          revealHTML = `
            <div class="geo-reveal-card">
              <div class="geo-row" style="justify-content:center;">
                <img class="geo-flag-mini" src="${flagUrl(q.iso, 80)}" alt="" onerror="this.style.display='none'" />
                <span>
                  <strong style="color:#4ade80;font-size:1.05rem;">${ctx.esc(q.country)}</strong>
                  — Capitale : <strong style="color:#ffb703;">${ctx.esc(q.capital)}</strong>
                  <small style="color:#94a3b8;">(${ctx.esc(q.continent)})</small>
                </span>
              </div>
              ${recapHTML}
            </div>
          `;
        }
      }

      const remSec = isReveal ? 0 : Math.max(0, Math.ceil(((state.qEndsAt || 0) - serverNow()) / 1000));
      const modeBadgeInfo = GAME_MODES[q.qType] || GAME_MODES.culture_geo;

      root.innerHTML = `
        <div class="card geo-box">
          <div class="geo-head-bar">
            <div class="geo-row">
              <span class="role-badge">QUESTION ${qIdx + 1} / ${questions.length}</span>
              <span class="geo-diff-pill" style="--dc:${diffInfo.color};">${diffInfo.icon} ${ctx.esc(q.diff)} ×${diffInfo.mult}</span>
              <span style="font-size:0.76rem;color:#94a3b8;font-weight:700;">${modeBadgeInfo.icon} ${modeBadgeInfo.label}</span>
            </div>
            <strong id="geo-sec-txt" style="font-size:1.1rem;color:${remSec <= 5 ? "#ef4444" : "#00d4ff"};">
              ${isReveal ? "RÉPONSE" : `⏱️ ${remSec}s`}
            </strong>
          </div>

          <div class="geo-timer-wrap">
            <div id="geo-timer-fill" class="geo-timer-fill ${remSec <= 5 ? "low" : ""}" style="width:${isReveal ? 0 : 100}%;"></div>
          </div>

          <div class="geo-stage-card">${stageHTML}</div>

          ${isMapQ ? `<div id="geo-map-host"></div>` : ""}

          ${answerZoneHTML}
          ${revealHTML}

          <div id="geo-players-bar" class="geo-players-bar">${renderPlayersBarHTML(state, qIdx, isReveal)}</div>

          ${isHost ? `
            <div class="geo-row" style="justify-content:center;">
              ${isReveal
                ? `<button type="button" id="geo-next" class="btn-primary">${qIdx + 1 < questions.length ? "▶ QUESTION SUIVANTE (3-2-1)" : "🏆 VOIR LE PODIUM"}</button>`
                : `<button type="button" id="geo-force-rev" class="btn-ghost btn-mini">⚡ Révéler maintenant</button>`
              }
            </div>
          ` : (isReveal ? `<p class="hint" style="text-align:center;">⏳ En attente que l'hôte (👑) passe à la suite...</p>` : "")}
        </div>
      `;

      if (isMapQ) {
        const mapHost = root.querySelector("#geo-map-host");
        mountInteractiveMap(mapHost, {
          q,
          isReveal,
          myAns,
          allAnswers: qAns,
          roster,
          canClick: q.qType === "map_click" && amInRoster && !myAns && !isReveal,
          initialContinent: state.singleContinent || "",
          onPickIso: (pickedIso, clickLat, clickLon) => {
            const pickedObj = countryByIso.get(pickedIso);
            submitMyAnswer({
              iso: pickedIso,
              clickLat,
              clickLon,
              text: pickedObj?.country || pickedIso.toUpperCase(),
              isCorrect: pickedIso === q.iso
            });
          }
        });
      }

      root.querySelectorAll("[data-ch]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.ch);
          submitMyAnswer({ choice: idx, text: q.choices[idx], isCorrect: idx === q.answerIdx });
        });
      });

      const jpInput = root.querySelector("#geo-type-input");
      const jpForm = root.querySelector("#geo-jp-form");
      if (jpInput) {
        jpInput.focus();
        jpInput.addEventListener("input", () => {
          const val = jpInput.value;
          if (isGeoAnswerMatch(val, q.accepted, false)) {
            submitMyAnswer({ text: val, isCorrect: true });
            return;
          }
          clearTimeout(jpDraftTimer);
          jpDraftTimer = setTimeout(() => pushJetPunkDraft(qIdx, jpInput.value), 550);
        });
      }
      if (jpForm) {
        jpForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const val = jpInput ? jpInput.value.trim() : "";
          if (!val) return;
          if (isGeoAnswerMatch(val, q.accepted, true)) {
            submitMyAnswer({ text: val, isCorrect: true });
          } else if (jpInput) {
            fx.ko();
            if (!localJpAttempts.some((t) => normalizeStr(t) === normalizeStr(val))) {
              localJpAttempts.push(val.slice(0, 36));
              if (localJpAttempts.length > 3) localJpAttempts.shift();
            }
            pushJetPunkDraft(qIdx, "");
            jpForm.classList.remove("geo-jp-shake");
            void jpForm.offsetWidth;
            jpForm.classList.add("geo-jp-shake");
            jpInput.select();
          }
        });
      }
      root.querySelector("#geo-jp-pass")?.addEventListener("click", () => {
        const currentVal = jpInput ? jpInput.value.trim() : "";
        submitMyAnswer({ text: currentVal, isCorrect: false, passed: true });
      });
      root.querySelector("#geo-force-rev")?.addEventListener("click", revealCurrentQuestion);
      root.querySelector("#geo-next")?.addEventListener("click", triggerNextFromReveal);
      return;
    }

    // PHASE 4 : PODIUM FINAL
    if (state.phase === "ended") {
      renderedQuestionKey = null;
      const scores = state.scores || {};
      const totalQ = questions.length || 1;
      const modeLabel = state.modeLabel || formatModesLabel(state.modes || [state.mode || "mix"]);

      if (revealedSoundKey !== `end_${state.matchId}`) {
        revealedSoundKey = `end_${state.matchId}`;
        fx.fanfare();
      }

      const ranked = rosterList.map((p) => {
        const s = scores[p.id] || { pts: 0, correct: 0, bestStreak: 0 };
        const pts = s.pts || 0;
        const rating = Math.round((pts / totalQ) * 10);
        return {
          ...p,
          pts,
          rating,
          correct: s.correct || 0,
          bestStreak: s.bestStreak || 0,
          acc: Math.round(((s.correct || 0) / totalQ) * 100)
        };
      }).sort((a, b) => b.pts - a.pts);

      root.innerHTML = `
        <div class="card geo-box" style="text-align:center;">
          <div class="badge" style="margin:0 auto;">${ctx.esc(modeLabel.toUpperCase())}</div>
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
                  <div style="text-align:right;">
                    <strong style="font-size:1.2rem;color:#ffb703;display:block;">${r.pts} pts</strong>
                    ${totalQ !== 10 ? `<small style="color:#38bdf8;font-weight:800;">Indice : ${r.rating} pts/10Q</small>` : ""}
                  </div>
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

  // Horloge fluide 100ms (question + décompte 3-2-1 synchronisé)
  const tickInterval = setInterval(() => {
    if (!latestState) return;

    if (latestState.phase === "question") {
      const totalMs = (latestState.timeSec || 18) * 1000;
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
      return;
    }

    if (latestState.phase === "countdown") {
      const remMs = (latestState.nextAt || 0) - serverNow();
      const sec = Math.max(0, Math.ceil(remMs / 1000));
      const lbl = sec > 0 ? String(sec) : "GO!";
      const cdEl = root.querySelector("#geo-cd-num");

      if (lastCdShown !== lbl) {
        lastCdShown = lbl;
        if (cdEl) {
          cdEl.textContent = lbl;
          cdEl.style.color = sec === 0 ? "#22c55e" : "#00d4ff";
          cdEl.style.animation = "none";
          void cdEl.offsetWidth;
          cdEl.style.animation = "";
        }
        fx.beep(sec === 0);
      }

      if (remMs <= 0 && ctx.isHost()) {
        const k = `go_${latestState.matchId}_${latestState.qIndex}`;
        if (lastAutoKey !== k) {
          lastAutoKey = k;
          launchNextQuestionAfterCountdown();
        }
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
      preservedViewBox = null;
      lastAutoKey = null;
      lastCdShown = null;
      revealedSoundKey = null;
      jpTrackedQKey = null;
      localJpAttempts = [];
      clearTimeout(autoTimer);
      clearTimeout(jpDraftTimer);
    }
    if (data?.phase !== "countdown") {
      lastCdShown = null;
    }
    render();
  });

  activeCleanup = () => {
    clearInterval(tickInterval);
    clearTimeout(autoTimer);
    clearTimeout(jpDraftTimer);
  };

  loadAllData();
  render();
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
