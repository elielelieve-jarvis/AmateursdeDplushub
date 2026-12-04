// =========================================================
// GÉOGRAPHIE GAMES V2 — CARTE DU MONDE INTERACTIVE + ATLAS 196 PAYS + CULTURE GÉO
// =========================================================

const GEO_PAYS_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT4LWHM3O6ZfApnqkWHXrUUUo1po4Ex-tN4pBRuh78ii8zl7pcvUiaNooxLeqPJ_V0uGE-QAER22PuY/pub?gid=1777413702&single=true&output=csv";
const GEO_CULTURE_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT4LWHM3O6ZfApnqkWHXrUUUo1po4Ex-tN4pBRuh78ii8zl7pcvUiaNooxLeqPJ_V0uGE-QAER22PuY/pub?gid=1349632882&single=true&output=csv";
const WORLD_ATLAS_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const DIFF_ORDER = ["Facile", "Moyen", "Difficile", "Expert"];
const CONTINENT_ORDER = ["Europe", "Amériques", "Asie", "Afrique", "Océanie"];

const DIFF_META = {
  Facile:    { icon: "🟢", color: "#22c55e", basePts: 100 },
  Moyen:     { icon: "🟡", color: "#facc15", basePts: 130 },
  Difficile: { icon: "🔴", color: "#f97316", basePts: 165 },
  Expert:    { icon: "💀", color: "#c084fc", basePts: 210 }
};

const GAME_MODES = {
  map_click:   { id: "map_click",   icon: "🗺️", label: "Clique sur la Carte", desc: "Localise le pays demandé directement sur la carte interactive" },
  map_name:    { id: "map_name",    icon: "🔍", label: "Pays sur la Carte",   desc: "Un pays s'illumine sur la carte — devine son nom (QCM ou JetPunk)" },
  flags:       { id: "flags",       icon: "🏳️", label: "Drapeaux HD",         desc: "Reconnais le pays à son drapeau haute définition" },
  capitals:    { id: "capitals",    icon: "🏛️", label: "Capitales",            desc: "Trouve la capitale du pays affiché" },
  reverse_cap: { id: "reverse_cap", icon: "🧭", label: "Pays par Capitale",    desc: "Retrouve le pays à partir de sa capitale" },
  culture:     { id: "culture",     icon: "📚", label: "Culture Géo & France", desc: "Reliefs, fleuves, records, France & Fun Facts (Sheet)" },
  mix:         { id: "mix",         icon: "🔄", label: "Grand Mix Mondial",    desc: "Enchaîne Carte interactive, Drapeaux, Capitales & Culture Géo" }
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
  if (!inp || inp.length < 2) return false;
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

function splitAliases(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "-") return [];
  return s.split(/[|;]/).map((x) => x.trim()).filter((x) => x && x !== "-");
}

function flagUrl(iso, width = 320) {
  const code = String(iso || "").trim().toLowerCase();
  return code && code !== "-" ? `https://flagcdn.com/w${width}/${code}.png` : "";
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
    const flagRaw = (r[3] || "").trim().toLowerCase();
    const ans = (r[4] || "").trim();
    const choices = [r[6], r[7], r[8], r[9]].map((x) => (x || "").trim()).filter(Boolean);
    return {
      cat: (r[0] || "Culture Géo").trim(),
      diff: normalizeDiff(r[1]),
      question: (r[2] || "").trim(),
      iso: flagRaw && flagRaw !== "-" ? flagRaw : "",
      answer: ans,
      aliases: splitAliases(r[5]),
      choices,
      funFact: (r[10] || "").trim()
    };
  }).filter((q) => q.question && q.answer && q.choices.length >= 2);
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
  let culturePool = [];
  let worldMapReady = false;
  let sheetStatus = "Chargement Atlas 196 pays + Culture Géo + Carte interactive...";

  // Configuration Hôte (Facile + Moyen actifs par défaut)
  let cfgMode = "map_click";
  let cfgInput = "qcm"; // "qcm" | "jetpunk"
  let cfgCount = 15;
  let cfgTimeSec = 18;
  let selectedDiffs = new Set(["Facile", "Moyen"]);
  let selectedContinents = new Set([...CONTINENT_ORDER]);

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

  function avatarMarkup(avatar, color, size = 28) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(avatar) : "";
    if (!src) return `<span style="width:${size}px;height:${size}px;border-radius:50%;background:${color};display:inline-block;flex-shrink:0;"></span>`;
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${color};object-fit:cover;background:#090b14;flex-shrink:0;" />`;
  }

  function getFilteredCountries() {
    return countriesPool.filter((c) => selectedDiffs.has(c.diff) && selectedContinents.has(c.continent));
  }

  function getFilteredCulture() {
    return culturePool.filter((q) => selectedDiffs.has(q.diff));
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
        padding: 11px; border-radius: 12px; text-align: left;
        background: rgba(10, 14, 26, 0.92); border: 1.5px solid rgba(255,255,255,0.14);
        color: #f8fafc; cursor: pointer; transition: 0.14s;
      }
      .geo-mode-btn.active {
        border-color: #22c55e; background: rgba(34, 197, 94, 0.18);
        box-shadow: 0 0 16px rgba(34, 197, 94, 0.25);
      }
      .geo-mode-btn strong { display: block; font-size: 0.9rem; margin-bottom: 3px; }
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
      .geo-land.highlight-target { fill: #fb5607 !important; stroke: #fef08a; stroke-width: 1.5; }
      .geo-land.picked-mine      { fill: #00d4ff !important; stroke: #ffffff; stroke-width: 1.4; }
      .geo-land.reveal-correct   { fill: #22c55e !important; stroke: #dcfce7; stroke-width: 1.6; }
      .geo-land.reveal-wrong     { fill: #ef4444 !important; stroke: #fecaca; stroke-width: 1.5; }

      .geo-pin {
        fill: #475569; stroke: #e2e8f0; stroke-width: 1; vector-effect: non-scaling-stroke;
        cursor: pointer; transition: fill 0.12s;
      }
      .geo-map-svg.clickable .geo-pin:hover { fill: #38bdf8; }
      .geo-pin.highlight-target { fill: #fb5607 !important; stroke: #fef08a; stroke-width: 1.8; }
      .geo-pin.picked-mine      { fill: #00d4ff !important; stroke: #ffffff; stroke-width: 1.8; }
      .geo-pin.reveal-correct   { fill: #22c55e !important; stroke: #ffffff; stroke-width: 2; }
      .geo-pin.reveal-wrong     { fill: #ef4444 !important; stroke: #ffffff; stroke-width: 1.8; }

      .geo-radar-ring {
        fill: none; stroke: #ffb703; stroke-width: 2.2; vector-effect: non-scaling-stroke;
        pointer-events: none; animation: geoRadar 1.3s ease-out infinite;
      }
      .geo-radar-ring.ok { stroke: #4ade80; }
      @keyframes geoRadar {
        0%   { opacity: 0.95; stroke-width: 2.8; }
        100% { opacity: 0.15; stroke-width: 0.6; }
      }

      /* QCM */
      .geo-choices { display: grid; grid-template-columns: repeat(2, 1fr); gap: 9px; max-width: 620px; width: 100%; margin: 0 auto; }
      @media (max-width: 560px) { .geo-choices { grid-template-columns: 1fr; } }
      .geo-choice-btn {
        padding: 13px 15px; border-radius: 12px;
        background: rgba(12, 16, 30, 0.95); border: 2px solid rgba(255,255,255,0.16);
        color: #f8fafc; font-weight: 800; font-size: 0.96rem; cursor: pointer; transition: 0.13s;
      }
      .geo-choice-btn:hover:not(:disabled) { border-color: #22c55e; transform: translateY(-2px); }
      .geo-choice-btn.picked  { border-color: #00d4ff; background: rgba(0, 212, 255, 0.2); }
      .geo-choice-btn.correct { border-color: #22c55e; background: rgba(34, 197, 94, 0.28); box-shadow: 0 0 18px rgba(34, 197, 94, 0.35); }
      .geo-choice-btn.wrong   { border-color: #ef4444; background: rgba(239, 68, 68, 0.22); opacity: 0.78; }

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

      /* RÉVÉLATION & JOUEURS LIVE */
      .geo-reveal-card {
        display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center;
        padding: 12px 16px; border-radius: 12px;
        background: rgba(34, 197, 94, 0.12); border: 1.5px solid #22c55e; font-size: 0.95rem;
      }
      .geo-funfact { font-size: 0.84rem; color: #cbd5e1; max-width: 640px; line-height: 1.35; }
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
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        padding: 6px 10px; border-radius: 8px; background: rgba(255,255,255,0.04); font-size: 0.84rem;
      }
    </style>
    <div id="geo-root"></div>
  `;

  const root = container.querySelector("#geo-root");

  async function loadAllData() {
    sheetStatus = "Chargement Atlas 196 pays + Culture Géo + Carte interactive...";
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
      culturePool = cultRes.value;
    }
    worldMapReady = mapRes.status === "fulfilled";

    sheetStatus = `✅ ${countriesPool.length} pays (Geo_Pays) • ${culturePool.length} questions Culture Géo • ${worldMapReady ? "🗺️ Carte interactive prête" : "⚠️ Carte hors-ligne"}`;
    render();
  }

  // --- WIDGET CARTE DU MONDE INTERACTIVE (ZOOM, DRAG, CLIC, MICRO-ÉTATS) ---
  function mountInteractiveMap(hostEl, { q, isReveal, myAns, canClick, initialContinent, onPickIso }) {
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

    let vb;
    if (isReveal && typeof q.lon === "number") {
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
        return "";
      }
      if (q.qType === "map_name" && iso === q.iso) return "highlight-target";
      if (q.qType === "map_click" && myPickedIso && iso === myPickedIso) return "picked-mine";
      return "";
    };

    const pinCountries = countriesPool.filter((c) => !polyIsos.has(c.iso) || tinyIsos.has(c.iso));
    const showPins = q.qType === "map_click" || isReveal || pinCountries.some((c) => c.iso === q.iso);
    const targetPt = projection([q.lon || 0, q.lat || 0]);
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
        </svg>
      </div>
    `;

    const svg = hostEl.querySelector(".geo-map-svg");
    const pins = [...svg.querySelectorAll(".geo-pin")];
    const radar = svg.querySelector(".geo-radar-ring");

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
    }
    applyVB();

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
        onPickIso(downIso);
      }
    };
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);
  }

  // --- GÉNÉRATION DES QUESTIONS ---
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
    const answerIdx = choices.findIndex((x) => x === answer);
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

  function makeCultureQuestion(cq, inputMode) {
    const choices = inputMode === "qcm" ? shuffle(cq.choices) : [];
    const answerIdx = choices.findIndex((x) => x === cq.answer);
    return {
      qType: "culture",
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

  function buildQuestions(mode, inputMode, count) {
    if (mode === "culture") {
      const pool = shuffle(getFilteredCulture());
      return pool.slice(0, Math.min(count, pool.length)).map((cq) => makeCultureQuestion(cq, inputMode));
    }

    const cPool = shuffle(getFilteredCountries());
    if (mode !== "mix") {
      return cPool.slice(0, Math.min(count, cPool.length)).map((c) => makeCountryQuestion(c, mode, inputMode));
    }

    const cultSpecialty = shuffle(getFilteredCulture().filter((q) => !["Capitales", "Drapeaux"].includes(q.cat)));
    const mixPattern = cultSpecialty.length > 0
      ? ["map_click", "flags", "map_name", "capitals", "culture"]
      : ["map_click", "flags", "map_name", "capitals", "reverse_cap"];

    const out = [];
    let ci = 0, qi = 0;
    for (let i = 0; i < count; i++) {
      const slot = mixPattern[i % mixPattern.length];
      if (slot === "culture" && qi < cultSpecialty.length) {
        out.push(makeCultureQuestion(cultSpecialty[qi++], inputMode));
      } else if (ci < cPool.length) {
        out.push(makeCountryQuestion(cPool[ci++], slot === "culture" ? "flags" : slot, inputMode));
      } else if (qi < cultSpecialty.length) {
        out.push(makeCultureQuestion(cultSpecialty[qi++], inputMode));
      }
    }
    return out;
  }

  async function startGame() {
    if (!ctx.isHost()) return;
    const questions = buildQuestions(cfgMode, cfgInput, cfgCount);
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
    clearTimeout(autoTimer);

    await ctx.setData("", {
      matchId: now,
      phase: "question",
      mode: cfgMode,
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
      answers: null
    });
  }

  async function submitMyAnswer({ choice = -1, text = "", iso = "", isCorrect = false }) {
    if (!latestState || latestState.phase !== "question") return;
    const qIdx = latestState.qIndex || 0;
    if (latestState.answers?.[qIdx]?.[ctx.myId]) return;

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

    await ctx.setData(`answers/${qIdx}/${ctx.myId}`, {
      choice,
      iso: iso || "",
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
      if (a && a.correct) {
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

    await ctx.updateData("", { phase: "reveal", scores: nextScores, nextAt: 0, revealAt: serverNow() });
  }

  // L'hôte déclenche manuellement le décompte 3-2-1 vers la question suivante (ou le Podium si fini)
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
            modeLabel: `${modeInfo.icon} ${modeInfo.label}`,
            diffsLabel: st.diffsLabel || "Mix",
            scoreLabel: `${r.pts} pts (${r.correct}/${totalQ})`,
            sortValue: r.pts,
            ts: Date.now()
          });
        }
      });
    }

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
      detail: `${st.diffsLabel || ""} • ` + ranked.map((r) => `${r.name}: ${r.pts}`).join(" / "),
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

    // PHASE 1 : CONFIGURATION
    if (!state.phase || state.phase === "setup") {
      renderedQuestionKey = null;
      const nbPlayers = Object.keys(ctx.getPlayers()).length;
      const availPool = cfgMode === "culture" ? getFilteredCulture() : getFilteredCountries();
      const hofList = Object.values(allRecords || {}).filter((r) => r && typeof r.pts === "number").sort((a, b) => b.pts - a.pts);

      root.innerHTML = `
        <div class="card geo-box">
          <div class="geo-status">
            <span>${ctx.esc(sheetStatus)}</span>
            <button type="button" id="geo-reload" class="btn-ghost btn-mini">↻ Recharger</button>
          </div>

          ${isHost ? `
            <h3 style="color:#22c55e;">🌍 1. Mode de jeu (${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""})</h3>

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
                <strong style="font-size:0.84rem;color:#ffb703;">🎯 Style de réponse</strong>
                ${cfgMode === "map_click" ? `
                  <div style="font-size:0.8rem;color:#38bdf8;font-weight:700;">🗺️ Clic direct sur la carte du monde interactive (zoom & glisser)</div>
                ` : `
                  <div class="geo-row">
                    <button type="button" class="geo-chip ${cfgInput === "qcm" ? "active" : ""}" style="--cc:#00d4ff;" data-inp="qcm">🎯 QCM (4 choix)</button>
                    <button type="button" class="geo-chip ${cfgInput === "jetpunk" ? "active" : ""}" style="--cc:#ff006e;" data-inp="jetpunk">⌨️ Saisie JetPunk</button>
                  </div>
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
                <strong style="font-size:0.84rem;color:#ffb703;">🔥 Difficultés actives</strong>
                <div class="geo-row">
                  ${DIFF_ORDER.map((d) => {
                    const meta = DIFF_META[d];
                    const cnt = cfgMode === "culture"
                      ? culturePool.filter((q) => q.diff === d).length
                      : countriesPool.filter((c) => c.diff === d && selectedContinents.has(c.continent)).length;
                    return `
                      <button type="button" class="geo-chip ${selectedDiffs.has(d) ? "active" : ""}" style="--cc:${meta.color};" data-diff="${d}">
                        ${meta.icon} ${d} (${cnt})
                      </button>
                    `;
                  }).join("")}
                </div>
              </div>

              ${cfgMode !== "culture" ? `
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
            </div>

            <button type="button" id="geo-start" class="btn-primary" ${availPool.length < 4 ? "disabled" : ""}>
              ${availPool.length < 4
                ? "SÉLECTIONNE AU MOINS 4 ÉLÉMENTS DANS LES FILTRES"
                : `🌍 LANCER : ${GAME_MODES[cfgMode].label.toUpperCase()} (${Math.min(cfgCount, availPool.length)} / ${availPool.length} DISPO)`}
            </button>
          ` : `
            <div style="text-align:center;padding:20px 10px;">
              <div style="font-size:2.6rem;margin-bottom:8px;">🌍</div>
              <h3>En attente de l'hôte...</h3>
              <p class="subtitle">L'hôte configure la carte interactive, les continents et les difficultés.</p>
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
              <div style="font-size:0.82rem;color:#94a3b8;">Aucun record pour l'instant — inaugure le classement !</div>
            `}
          </div>
        </div>
      `;

      root.querySelector("#geo-reload")?.addEventListener("click", loadAllData);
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

      // Révélation auto uniquement quand tous les joueurs ont répondu (ZÉRO skip auto après reveal !)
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
        stageHTML = `
          <div class="geo-q-label">📚 ${ctx.esc(q.cat || "Culture Géo")}</div>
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
              ${myAns.correct ? `✅ TROUVÉ ! « ${ctx.esc(q.answer)} »` : `⏭️ Passé — réponse révélée dans un instant...`}
            </div>
          `;
        } else if (!isReveal) {
          answerZoneHTML = `
            <form id="geo-jp-form" class="geo-jp-form">
              <input id="geo-type-input" type="text" maxlength="44" placeholder="Tape ta réponse (validation auto façon JetPunk)..." autocomplete="off" spellcheck="false" />
              <button type="submit" class="btn-primary" style="padding:10px 16px;">OK</button>
              <button type="button" id="geo-jp-pass" class="btn-ghost" style="padding:10px 14px;">Passer</button>
            </form>
          `;
        }
      }

      let revealHTML = "";
      if (isReveal) {
        let extraLine = "";
        if (q.qType === "map_click" && myAns && !myAns.correct && myAns.iso) {
          const clickedC = countryByIso.get(myAns.iso);
          if (clickedC) {
            const km = haversineKm(clickedC.lat, clickedC.lon, q.lat, q.lon);
            extraLine = `<div style="font-size:0.84rem;color:#fca5a5;">📍 Tu as cliqué sur <strong>${ctx.esc(clickedC.country)}</strong> (à ${km.toLocaleString("fr-FR")} km)</div>`;
          }
        }
        if (q.qType === "culture") {
          revealHTML = `
            <div class="geo-reveal-card">
              <div><strong style="color:#4ade80;font-size:1.08rem;">✅ ${ctx.esc(q.answer)}</strong></div>
              ${q.funFact ? `<div class="geo-funfact">💡 ${ctx.esc(q.funFact)}</div>` : ""}
            </div>
          `;
        } else {
          revealHTML = `
            <div class="geo-reveal-card">
              <div class="geo-row" style="justify-content:center;">
                <img class="geo-flag-mini" src="${flagUrl(q.iso, 80)}" alt="" onerror="this.style.display='none'" />
                <span>
                  <strong style="color:#4ade80;font-size:1.05rem;">${ctx.esc(q.country)}</strong>
                  • Capitale : <strong style="color:#ffb703;">${ctx.esc(q.capital)}</strong>
                  <small style="color:#94a3b8;">(${ctx.esc(q.continent)})</small>
                </span>
              </div>
              ${extraLine}
            </div>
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
              <span style="font-size:0.76rem;color:#94a3b8;font-weight:700;">${GAME_MODES[q.qType]?.icon || "🌍"} ${GAME_MODES[q.qType]?.label || "Géo"}</span>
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
          canClick: q.qType === "map_click" && amInRoster && !myAns && !isReveal,
          initialContinent: state.singleContinent || "",
          onPickIso: (pickedIso) => {
            const pickedObj = countryByIso.get(pickedIso);
            submitMyAnswer({
              iso: pickedIso,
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
      root.querySelector("#geo-jp-pass")?.addEventListener("click", () => submitMyAnswer({ text: "", isCorrect: false }));
      root.querySelector("#geo-force-rev")?.addEventListener("click", revealCurrentQuestion);
      root.querySelector("#geo-next")?.addEventListener("click", triggerNextFromReveal);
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
          <div class="badge" style="margin:0 auto;">${modeInfo.icon} ${ctx.esc(modeInfo.label.toUpperCase())}</div>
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
      clearTimeout(autoTimer);
    }
    if (data?.phase !== "countdown") {
      lastCdShown = null;
    }
    render();
  });

  activeCleanup = () => {
    clearInterval(tickInterval);
    clearTimeout(autoTimer);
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
