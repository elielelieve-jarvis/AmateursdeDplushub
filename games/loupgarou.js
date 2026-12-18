// =========================================================
// LOUP-GAROU 3D — version 0.1 (carte : Village, forêt et montagne)
// Monde ouvert à la première personne, vocal de proximité, cycle jour/nuit, vote.
// Règles de référence : document « Loup-garou — règles de référence ».
// =========================================================
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

let activeCleanup = null;

// ---------------- RÉGLAGES ----------------
const SPEED = {
  walk: 8, sprint: 11.6, sprintDur: 10, recWalk: 15, recIdle: 8, crouch: 4, swim: 7, ladder: 5.2,
  wWalk: 10, wSprint: 28, wSprintDur: 4, wWindDur: 5, wWindSpeed: 6, wRec: 8, chargeSpeed: 6
};
const ATTACK = { quickDmg: 25, quickRange: 2.5, quickHalfAngle: Math.PI / 4, quickVert: Math.PI / 6, quickCd: 0.8, chargeTime: 1, chargedDmg: 75, chargedLen: 3, chargedRadius: 0.35 };
const VOICE = { radius: 35, cryRadius: 100, wolfRatio: Math.pow(2, -8 / 12) };
const DOOR = { w: 1.2, h: 2.4, bw: 2.6, bh: 3.6 };
const WHEAT_H = 1.7;
const DUR = {
  normal: { dawn: 3, vote: 90, hang: 6, day: 420, dusk: 3, transform: 3, night: 240 },
  short: { dawn: 3, vote: 30, hang: 5, day: 60, dusk: 3, transform: 3, night: 45 }
};
const PHASE_LABEL = { dawn: "Aube", vote: "Vote", hang: "Pendaison", day: "Jour", dusk: "Crépuscule", transform: "Transformation", night: "Nuit", end: "Fin de partie" };
const GRAV = 20, JUMP_H = 1.2, EYE = 1.62, EYE_C = 1.1, EYE_W = 1.95, WATER = -1.2;
const S = 510, HALF = S / 2, F = 2;
const SKY = { day: 0x9fc0d8, night: 0x0b1224, wolf: 0x8a8a8a };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// ---------------- MONDE (déterministe : identique chez tous les joueurs) ----------------
function makeWorldData() {
  let seed = 1234;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const riverX = (z) => F * (45 + 8 * Math.sin(z / F / 28));
  const PEAK = { x: 92 * F, z: -88 * F, h: 36, r: 62 * F };
  const ROCK = { x0: -180, x1: -160, z0: -200, z1: -180, h: 12 };
  function terrainH(x, z) {
    const u = x / F, v = z / F;
    const w = ss((-u - 25) / 45);
    let y = w * (Math.sin(u * 0.045 + 1) * Math.cos(v * 0.05) * 2.5 + Math.sin(v * 0.11 + u * 0.03) * 1.2 + 2);
    y += ss((v - 70) / 50) * 2.5 * ss((20 - u) / 30);
    y = Math.max(y, PEAK.h * ss(1 - Math.hypot(x - PEAK.x, z - PEAK.z) / PEAK.r));
    const e = Math.min(x - ROCK.x0, ROCK.x1 - x, z - ROCK.z0, ROCK.z1 - z);
    if (e > -1.5) y = Math.max(y, ROCK.h * ss((e + 1.5) / 1.5));
    const dr = Math.abs(x - riverX(z));
    if (dr < 10) { const t = ss((10 - dr) / 5); y = y * (1 - t) - 2.6 * t; }
    return y;
  }
  const onRoad = (x, z) => {
    const u = x / F, v = z / F;
    return (Math.abs(z) < 3 && u > -70 && u < 125) || (Math.abs(x) < 2.5 && z > -80 && v < 70) ||
      (Math.abs(z + 80) < 2 && u > 0 && u < 60) || (Math.abs(x - 200) < 2.5 && v > 0 && v < 60);
  };
  const inPlace = (x, z) => Math.abs(x) < 15 && Math.abs(z) < 15;
  const inFields = (x, z) => x > 64 * F && x < 122 * F && z > 68 * F && z < 122 * F;
  const MILLX = riverX(-104) + 12.7;
  const BUILD = [
    { n: "Maison", x: -28, z: -22, w: 8, d: 10, e: 6, r: 8.5, door: "e" },
    { n: "Maison", x: -28, z: 22, w: 8, d: 10, e: 6, r: 8.5, door: "e" },
    { n: "Maison", x: 22, z: -22, w: 8, d: 10, e: 6, r: 8.5, door: "w" },
    { n: "Maison", x: 22, z: 22, w: 8, d: 10, e: 6, r: 8.5, door: "w" },
    { n: "Maison", x: -16, z: -32, w: 10, d: 8, e: 6, r: 8.5, door: "s" },
    { n: "Maison", x: 14, z: -32, w: 10, d: 8, e: 6, r: 8.5, door: "s" },
    { n: "Maison", x: -14, z: 34, w: 10, d: 8, e: 6, r: 8.5, door: "n" },
    { n: "Maison", x: 14, z: 34, w: 10, d: 8, e: 6, r: 8.5, door: "n" },
    { n: "Maison", x: -46, z: 20, w: 8, d: 10, e: 6, r: 8.5, door: "e" },
    { n: "Maison", x: -50, z: -26, w: 8, d: 10, e: 6, r: 8.5, door: "e" },
    { n: "Auberge", x: -32, z: -8, w: 12, d: 12, e: 6, r: 10, door: "e" },
    { n: "Église", x: 0, z: -46, w: 12, d: 24, e: 8, r: 13, door: "s", big: true },
    { n: "Moulin", x: MILLX / F, z: -52, w: 8, d: 8, e: 5, r: 8, door: "e" },
    { n: "Grange", x: 88, z: 55, w: 12, d: 16, e: 6, r: 10, door: "s", big: true },
    { n: "Ferme", x: 106, z: 30, w: 8, d: 10, e: 6, r: 8.5, door: "w" },
    { n: "Cabane du chasseur", x: -85, z: 70, w: 6, d: 6, e: 3, r: 5.5, door: "e" }
  ].map((b) => ({ ...b, x: b.x * F, z: b.z * F }));
  const CHURCH = BUILD.find((b) => b.n === "Église");
  const CLOCHER = { x: 0, z: CHURCH.z - 14.5, s: 5, h: 18 };
  const MIRADORS = [{ x: -120, z: -120, h: 8 }, { x: 56, z: 88, h: 6 }];
  const BRIDGES = [{ z: 0 }, { z: -80 }];
  const LANTERNS = [[-14, -14], [14, -14], [-14, 14], [14, 14]];
  const nearBuild = (x, z, m) => BUILD.some((b) => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m) ||
    Math.hypot(x - CLOCHER.x, z - CLOCHER.z) < 5 + m || MIRADORS.some((o) => Math.hypot(x - o.x, z - o.z) < 3 + m);
  const forest = (x, z) => {
    const h = terrainH(x, z), u = x / F, v = z / F;
    if (Math.abs(x - riverX(z)) < 12 || inPlace(x, z) || inFields(x, z) || onRoad(x, z)) return false;
    if (nearBuild(x, z, 5) || Math.hypot(x + 140, z - 50) < 16 || inWheat(x, z, 4)) return false;
    if (x > ROCK.x0 - 3 && x < ROCK.x1 + 3 && z > ROCK.z0 - 3 && z < ROCK.z1 + 3) return false;
    if (Math.hypot(x - PEAK.x, z - PEAK.z) < PEAK.r && h > 2) return h < 26 && rnd() < 0.3;
    if (u < -40 || (v < -72 && u < 28) || (v > 54 && u < 30)) return rnd() < 0.85;
    return false;
  };
  const WHEAT = [132, 145, 158, 171, 184].map((zc) => ({ x0: 140, x1: 222, z0: zc - 3, z1: zc + 3 }));
  const inWheat = (x, z, m = 0) => WHEAT.some((r) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m);
  const TREES = [];
  for (let gx = -HALF + 3; gx < HALF - 2; gx += 6) for (let gz = -HALF + 3; gz < HALF - 2; gz += 6) {
    const x = gx + (rnd() - 0.5) * 4.5, z = gz + (rnd() - 0.5) * 4.5;
    if (forest(x, z)) TREES.push({ x, z, s: 0.8 + rnd() * 0.7 });
  }
  function groundColor(x, z, h, slope) {
    if (h < -0.5) return [178, 165, 120];
    if (slope > 1.1 || h > 24) return [128, 124, 118];
    if (inPlace(x, z) || onRoad(x, z)) return [170, 145, 105];
    if (inFields(x, z)) return (Math.floor((x - 128) / 14) % 2) ? [196, 180, 92] : [128, 158, 74];
    const t = clamp(h / 20);
    return [96 - t * 20, 140 - t * 30, 74 - t * 10];
  }
  return { WHEAT, riverX, PEAK, ROCK, terrainH, BUILD, CLOCHER, MIRADORS, BRIDGES, LANTERNS, TREES, groundColor, MILL: BUILD.find((b) => b.n === "Moulin") };
}

// petite fusion de géométries (pas d'import map sur le site)
function mergeGeos(list) {
  const pos = [], nor = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

function mergeGeosUV(list) {
  const pos = [], nor = [], uv = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// ---------------- PITCH SHIFT (voix grave des loups) ----------------
const PITCH_WORKLET = `
class LGPitch extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'ratio', defaultValue: 1, minValue: 0.25, maxValue: 2 }]; }
  constructor() { super(); this.size = 8192; this.buf = new Float32Array(this.size); this.w = 0; this.ph = 0; this.win = 2400; }
  read(p) { const s = this.size; p = ((p % s) + s) % s; const i = p | 0, f = p - i; return this.buf[i] * (1 - f) + this.buf[(i + 1) % s] * f; }
  process(inputs, outputs, params) {
    const inp = inputs[0] && inputs[0][0], out = outputs[0];
    if (!out || !out[0]) return true;
    const o = out[0], r = params.ratio[0];
    for (let n = 0; n < o.length; n++) {
      const x = inp ? inp[n] : 0;
      this.buf[this.w] = x;
      if (r === 1) { o[n] = x; }
      else {
        this.ph += (1 - r) / this.win; this.ph -= Math.floor(this.ph);
        const p2 = (this.ph + 0.5) % 1;
        const g1 = 1 - Math.abs(2 * this.ph - 1), g2 = 1 - Math.abs(2 * p2 - 1);
        o[n] = this.read(this.w - this.ph * this.win) * g1 + this.read(this.w - p2 * this.win) * g2;
      }
      this.w = (this.w + 1) % this.size;
    }
    for (let c = 1; c < out.length; c++) out[c].set(o);
    return true;
  }
}
registerProcessor('lg-pitch', LGPitch);
`;

// =========================================================
export function mount(container, ctx) {
  const me = ctx.myId;
  const now = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const esc = ctx.esc || ((s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const disposers = [];
  const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); disposers.push(() => t.removeEventListener(ev, fn, opt)); };
  const settings = (() => { try { return { vol: 1.5, sens: 1, ...JSON.parse(localStorage.getItem("lg_settings") || "{}") }; } catch { return { vol: 1.5, sens: 1 }; } })();
  const saveSettings = () => { try { localStorage.setItem("lg_settings", JSON.stringify(settings)); } catch {} };

  container.innerHTML = `
  <style>
    .lg-shell { position: relative; width: 100%; height: min(78vh, 760px); background: #05070c; border-radius: 14px; overflow: hidden; font-family: inherit; color: #eef2f7; user-select: none; }
    .lg-shell:fullscreen { height: 100vh; border-radius: 0; }
    .lg-shell canvas.lg-gl { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .lg-ov { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; background: rgba(4,6,12,.72); padding: 16px; z-index: 5; }
    .lg-ov.on { display: flex; }
    .lg-card { background: #10151f; border: 1px solid rgba(255,255,255,.14); border-radius: 14px; padding: 18px 20px; width: min(560px, 100%); max-height: 100%; overflow: auto; }
    .lg-card h2 { margin: 0 0 6px; font-size: 1.35rem; }
    .lg-card p { margin: 0 0 12px; color: #aab4c4; font-size: .92rem; }
    .lg-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin: 8px 0; }
    .lg-btn { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.16); color: #eef2f7; border-radius: 10px; min-height: 40px; padding: 0 14px; cursor: pointer; font: inherit; font-weight: 600; }
    .lg-btn:hover { background: rgba(255,255,255,.15); }
    .lg-btn.main { background: #c8463a; border-color: transparent; }
    .lg-btn.on { background: #f0b545; color: #1b1404; border-color: transparent; }
    .lg-players { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 12px; }
    .lg-chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: rgba(255,255,255,.07); font-size: .86rem; }
    .lg-chip i { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
    .lg-chip.dead { opacity: .45; text-decoration: line-through; }
    .lg-meter { height: 8px; width: 180px; background: rgba(255,255,255,.1); border-radius: 5px; overflow: hidden; position: relative; }
    .lg-meter b { position: absolute; inset: 0 auto 0 0; background: #46c46a; width: 0; }
    .lg-meter u { position: absolute; top: -2px; bottom: -2px; width: 2px; background: #f0b545; }
    .lg-hud { position: absolute; inset: 0; pointer-events: none; z-index: 2; }
    .lg-top { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); background: rgba(8,11,18,.78); border: 1px solid rgba(255,255,255,.12); border-radius: 999px; padding: 6px 16px; font-weight: 700; font-size: .95rem; white-space: nowrap; }
    .lg-left { position: absolute; left: 10px; top: 10px; width: 210px; background: rgba(8,11,18,.78); border: 1px solid rgba(255,255,255,.12); border-radius: 12px; padding: 10px; font-size: .82rem; }
    .lg-left .r { display: flex; justify-content: space-between; margin: 2px 0; }
    .lg-left .r span:first-child { color: #9aa6b8; }
    .lg-bar { height: 7px; background: rgba(255,255,255,.1); border-radius: 5px; overflow: hidden; margin: 3px 0 7px; }
    .lg-bar b { display: block; height: 100%; width: 100%; background: #c8463a; }
    .lg-role { font-weight: 800; font-size: .95rem; margin-bottom: 6px; }
    .lg-right { position: absolute; right: 10px; top: 10px; width: 170px; background: rgba(8,11,18,.78); border: 1px solid rgba(255,255,255,.12); border-radius: 12px; padding: 8px 10px; font-size: .8rem; }
    .lg-right div { display: flex; align-items: center; gap: 6px; margin: 2px 0; }
    .lg-right i { width: 9px; height: 9px; border-radius: 50%; display: inline-block; flex: none; }
    .lg-right .dead { opacity: .4; text-decoration: line-through; }
    .lg-keys { position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); background: rgba(8,11,18,.78); border-radius: 999px; padding: 5px 14px; font-size: .76rem; color: #aab4c4; white-space: nowrap; max-width: calc(100% - 20px); overflow: hidden; text-overflow: ellipsis; }
    .lg-cross { position: absolute; left: 50%; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; }
    .lg-cross::before, .lg-cross::after { content: ""; position: absolute; background: rgba(255,255,255,.85); }
    .lg-cross::before { left: 6px; top: 0; width: 2px; height: 14px; } .lg-cross::after { top: 6px; left: 0; height: 2px; width: 14px; }
    .lg-toast { position: absolute; top: 54px; left: 50%; transform: translateX(-50%); background: rgba(8,11,18,.88); border: 1px solid rgba(255,255,255,.16); border-radius: 12px; padding: 8px 16px; font-weight: 700; display: none; text-align: center; max-width: 90%; }
    .lg-charge { position: absolute; left: 50%; top: calc(50% + 22px); transform: translateX(-50%); width: 80px; height: 5px; background: rgba(255,255,255,.15); border-radius: 4px; overflow: hidden; display: none; }
    .lg-charge b { display: block; height: 100%; width: 0; background: #c8463a; }
    .lg-micdot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: #555; margin-left: 4px; vertical-align: middle; }
    .lg-fs { position: absolute; right: 10px; bottom: 10px; z-index: 3; pointer-events: auto; }
    .lg-vote { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; margin: 10px 0; }
    .lg-vote button { text-align: left; }
    .lg-vote small { color: #f0b545; margin-left: 6px; }
    .lg-sec { border-top: 1px solid rgba(255,255,255,.12); margin-top: 12px; padding-top: 10px; }
    .lg-sec h3 { margin: 0 0 6px; font-size: .95rem; }
    .lg-grid { display: flex; flex-wrap: wrap; gap: 6px; }
    .lg-grid .lg-btn { min-height: 34px; padding: 0 10px; font-size: .85rem; }
    .lg-slider { display: flex; gap: 10px; align-items: center; margin: 6px 0; font-size: .88rem; }
    .lg-slider input { flex: 1; }
  </style>
  <div class="lg-shell" id="lg-shell">
    <canvas class="lg-gl" id="lg-gl"></canvas>
    <div class="lg-hud" id="lg-hud">
      <div class="lg-top" id="lg-top">Loup-Garou</div>
      <div class="lg-toast" id="lg-toast"></div>
      <div class="lg-left" id="lg-left">
        <div class="lg-role" id="lg-role">–</div>
        <div class="r"><span>PV</span><span id="lg-hpT">100</span></div>
        <div class="lg-bar"><b id="lg-hp"></b></div>
        <div class="r"><span>Endurance</span><span id="lg-stT">–</span></div>
        <div class="lg-bar"><b id="lg-st" style="background:#5fb0e0"></b></div>
        <div class="r"><span>Micro</span><span id="lg-micT">coupé<i class="lg-micdot" id="lg-micdot"></i></span></div>
        <div class="r"><span>Dernière chute</span><span id="lg-fall">–</span></div>
      </div>
      <div class="lg-right" id="lg-right"></div>
      <div class="lg-cross"></div>
      <div class="lg-charge" id="lg-charge"><b></b></div>
      <div class="lg-keys" id="lg-keys">ZQSD · Maj sprint · Espace saut · C accroupi · E porte · V crier · B voter · M menu</div>
    </div>
    <button class="lg-btn lg-fs" id="lg-fsbtn">Plein écran</button>
    <div class="lg-ov" id="lg-ov"><div class="lg-card" id="lg-card"></div></div>
    <div class="lg-ov" id="lg-menu" style="z-index:6"><div class="lg-card" id="lg-mcard" style="width:min(640px,100%)"></div></div>
  </div>`;
  const $ = (id) => container.querySelector("#" + id);
  const shell = $("lg-shell"), gl = $("lg-gl"), ov = $("lg-ov"), card = $("lg-card");
  on($("lg-fsbtn"), "click", () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else shell.requestFullscreen?.().catch(() => {});
  });

  // ---------------- MONDE 3D ----------------
  const W = makeWorldData();
  const { terrainH, riverX } = W;
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: gl, antialias: true }); }
  catch (e) { card.innerHTML = "<h2>3D indisponible</h2><p>Ton navigateur n'a pas pu démarrer WebGL.</p>"; ov.classList.add("on"); return; }
  R.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY.day);
  scene.fog = new THREE.Fog(SKY.day, 90, 420);
  const cam = new THREE.PerspectiveCamera(75, 1, 0.05, 900);
  const hemi = new THREE.HemisphereLight(0xe6f0ff, 0x6a6048, 1.4);
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 300 });
  sun.shadow.bias = -0.0006;
  scene.add(hemi, sun, sun.target);

  const envMats = []; // matériaux du décor (pour la vision grise des loups)
  const matCache = {};
  const M = (c) => {
    if (matCache[c]) return matCache[c];
    const m = new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    m.userData.base = new THREE.Color(c);
    envMats.push(m); return (matCache[c] = m);
  };
  const solids = [], blockers = [], ladders = [];
  const addSolid = (x0, x1, y0, y1, z0, z1) => solids.push({ x0, x1, y0, y1, z0, z1 });
  function box(w, h, d, col, x, y, z, solid) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(col));
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m);
    if (solid) addSolid(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2);
    return m;
  }
  // terrain
  let terrainGeo, terrainCol, terrainGrey;
  {
    const seg = 240; terrainGeo = new THREE.PlaneGeometry(S, S, seg, seg); terrainGeo.rotateX(-Math.PI / 2);
    const p = terrainGeo.attributes.position, col = [], grey = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = terrainH(x, z);
      p.setY(i, h);
      const sl = Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
      const c = W.groundColor(x, z, h, sl);
      col.push(c[0] / 255, c[1] / 255, c[2] / 255);
      const l = (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255; grey.push(l, l, l);
    }
    terrainCol = new THREE.Float32BufferAttribute(col, 3); terrainGrey = new THREE.Float32BufferAttribute(grey, 3);
    terrainGeo.setAttribute("color", terrainCol);
    terrainGeo.computeVertexNormals();
    const t = new THREE.Mesh(terrainGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    t.receiveShadow = true; scene.add(t);
    const wm = new THREE.MeshLambertMaterial({ color: 0x3f7aa0, transparent: true, opacity: 0.82 }); wm.userData.base = new THREE.Color(0x3f7aa0); envMats.push(wm);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2), wm);
    w.position.y = WATER; scene.add(w);
  }
  function ladder(x, z, nx, nz, y0, y1, inset) {
    ladders.push({ x, z, nx, nz, y0, y1, inset });
    const parts = [], len = y1 - y0, px = -nz, pz = nx;
    for (const s of [-1, 1]) parts.push(new THREE.BoxGeometry(0.07, len, 0.07).translate(px * 0.25 * s, len / 2, pz * 0.25 * s));
    for (let y = 0.3; y < len; y += 0.35) parts.push(new THREE.BoxGeometry(Math.abs(px) * 0.5 + 0.04, 0.05, Math.abs(pz) * 0.5 + 0.04).translate(0, y, 0));
    const m = new THREE.Mesh(mergeGeos(parts), M(0x6b4a2c)); m.position.set(x, y0, z); m.castShadow = true; scene.add(m);
  }
  const roofGeo = (short, long, h) => {
    const sh = new THREE.Shape([new THREE.Vector2(-short / 2 - 0.4, 0), new THREE.Vector2(short / 2 + 0.4, 0), new THREE.Vector2(0, h)]);
    return new THREE.ExtrudeGeometry(sh, { depth: long + 0.8, bevelEnabled: false }).translate(0, 0, -(long + 0.8) / 2);
  };
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x7a4632, flatShading: true, side: THREE.DoubleSide });
  roofMat.userData.base = new THREE.Color(0x7a4632); envMats.push(roofMat);
  const doors = []; // { pivot, solid, open, cx, cz, ang }
  const T = 0.3; // épaisseur des murs
  function wallBox(x0, x1, y0, y1, z0, z1, col) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    if (w <= 0.01 || h <= 0.01 || d <= 0.01) return;
    box(w, h, d, col, x0 + w / 2, y0 + h / 2, z0 + d / 2, true);
    blockers.push({ x0, x1, z0, z1 });
  }
  W.BUILD.forEach((b) => {
    const base = terrainH(b.x, b.z), wall = b.n === "Église" ? 0xa9a2b0 : b.n === "Grange" ? 0x8a5a3a : 0xbdb3a0;
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, yb = base - 2, yt = base + b.e;
    const dw = b.big ? DOOR.bw : DOOR.w, dh = b.big ? DOOR.bh : DOOR.h;
    // sol intérieur
    box(b.w - 0.1, 0.3, b.d - 0.1, 0x5a4a3a, b.x, base - 0.1, b.z, true);
    // 4 murs, ouverture côté porte
    const sides = { n: [x0, x1, z0, z0 + T], s: [x0, x1, z1 - T, z1], w: [x0, x0 + T, z0, z1], e: [x1 - T, x1, z0, z1] };
    for (const [k, [a0, a1, c0, c1]] of Object.entries(sides)) {
      if (k !== b.door) { wallBox(a0, a1, yb, yt, c0, c1, wall); continue; }
      if (k === "n" || k === "s") {
        wallBox(a0, b.x - dw / 2, yb, yt, c0, c1, wall); wallBox(b.x + dw / 2, a1, yb, yt, c0, c1, wall);
        wallBox(b.x - dw / 2, b.x + dw / 2, base + dh, yt, c0, c1, wall);
      } else {
        wallBox(a0, a1, yb, yt, c0, b.z - dw / 2, wall); wallBox(a0, a1, yb, yt, b.z + dw / 2, c1, wall);
        wallBox(a0, a1, base + dh, yt, b.z - dw / 2, b.z + dw / 2, wall);
      }
    }
    // toit (visible de l'intérieur)
    const along = b.d >= b.w, r = new THREE.Mesh(roofGeo(along ? b.w : b.d, along ? b.d : b.w, b.r - b.e), roofMat);
    r.position.set(b.x, yt, b.z); if (!along) r.rotation.y = Math.PI / 2; r.castShadow = true; scene.add(r);
    // porte qui pivote (touche E)
    const f = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.door];
    const cx = b.x + f[0] * (b.w / 2 - T / 2), cz = b.z + f[1] * (b.d / 2 - T / 2);
    const alongX = !f[0]; // porte dans un mur orienté selon x
    const hx = alongX ? cx - dw / 2 : cx, hz = alongX ? cz : cz - dw / 2;
    const pivot = new THREE.Group(); pivot.position.set(hx, base, hz); scene.add(pivot);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(alongX ? dw : 0.08, dh, alongX ? 0.08 : dw), M(0x4a3020));
    panel.position.set(alongX ? dw / 2 : 0, dh / 2, alongX ? 0 : dw / 2); panel.castShadow = true; pivot.add(panel);
    const solid = { x0: cx - (alongX ? dw / 2 : 0.06), x1: cx + (alongX ? dw / 2 : 0.06), y0: base, y1: base + dh, z0: cz - (alongX ? 0.06 : dw / 2), z1: cz + (alongX ? 0.06 : dw / 2), off: false };
    solids.push(solid); blockers.push(solid);
    // ouverture vers l'intérieur
    doors.push({ pivot, solid, open: false, cx, cz, ang: 0, target: 0, openAng: alongX ? f[1] * Math.PI / 2 : -f[0] * Math.PI / 2 });
    // fenêtres décoratives
    const fx = b.x + f[0] * (b.w / 2 + 0.05), fz = b.z + f[1] * (b.d / 2 + 0.05);
    const off = f[0] ? b.d / 2 - 2 : b.w / 2 - 2;
    for (const sgn of [-1, 1]) for (const y of b.e >= 6 ? [1.7, 4.5] : [1.6]) box(f[0] ? 0.1 : 1, 1, f[0] ? 1 : 0.1, 0x3c5566, fx + (f[0] ? 0 : sgn * off), base + y, fz + (f[0] ? sgn * off : 0));
  });
  {
    const c = W.CLOCHER, base = terrainH(c.x, c.z);
    box(c.s, c.h + 2, c.s, 0x9b93a3, c.x, base + c.h / 2 - 1, c.z, true);
    blockers.push({ x0: c.x - 2.5, x1: c.x + 2.5, z0: c.z - 2.5, z1: c.z + 2.5 });
    for (const [dx, dz, w, d] of [[0, -2.35, 5, 0.3], [2.35, 0, 0.3, 5], [-2.35, 0, 0.3, 5]]) box(w, 1.1, d, 0x9b93a3, c.x + dx, base + c.h + 0.55, c.z + dz, true);
    box(1.6, 1.1, 0.3, 0x9b93a3, c.x - 1.7, base + c.h + 0.55, c.z + 2.35, true); box(1.6, 1.1, 0.3, 0x9b93a3, c.x + 1.7, base + c.h + 0.55, c.z + 2.35, true);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.4, 2.2, 0.4, 0x9b93a3, c.x + sx * 2.3, base + c.h + 1.1, c.z + sz * 2.3, true);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 4, 4), M(0x5a4a6a)); roof.position.set(c.x, base + c.h + 4.2, c.z); roof.rotation.y = Math.PI / 4; scene.add(roof);
    ladder(c.x, c.z - 2.55, 0, -1, base, base + c.h, 1.2);
  }
  for (const m of W.MIRADORS) {
    const base = terrainH(m.x, m.z), top = base + m.h;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.25, m.h, 0.25, 0x5e4630, m.x + sx * 1.35, base + m.h / 2, m.z + sz * 1.35, true);
    box(3, 0.3, 3, 0x7a5a3a, m.x, top - 0.15, m.z, true);
    box(3, 1, 0.12, 0x7a5a3a, m.x, top + 0.5, m.z - 1.45, true);
    box(0.12, 1, 3, 0x7a5a3a, m.x - 1.45, top + 0.5, m.z, true); box(0.12, 1, 3, 0x7a5a3a, m.x + 1.45, top + 0.5, m.z, true);
    box(1, 1, 0.12, 0x7a5a3a, m.x - 1, top + 0.5, m.z + 1.45, true);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.4, 4), M(0x7a4632)); roof.position.set(m.x, top + 3.1, m.z); roof.rotation.y = Math.PI / 4; scene.add(roof);
    ladder(m.x + 0.6, m.z + 1.6, 0, 1, base, top, 1.4);
  }
  ladder(-170, W.ROCK.z1 + 1.55, 0, 1, terrainH(-170, W.ROCK.z1 + 1.7), W.ROCK.h, 2.6);
  for (const br of W.BRIDGES) {
    const rx = riverX(br.z);
    box(22, 0.35, 4, 0x8a6a46, rx, 0.17, br.z, true);
    box(22, 0.9, 0.15, 0x6b4f33, rx, 0.8, br.z - 2, true); box(22, 0.9, 0.15, 0x6b4f33, rx, 0.8, br.z + 2, true);
  }
  { const wh = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.8, 10), M(0x6b4f33)); wh.rotation.z = Math.PI / 2; wh.position.set(W.MILL.x - 4.6, 0.6, W.MILL.z); scene.add(wh); }
  box(4, 3.2, 1, 0x1a1816, 140, terrainH(140, -120) + 1.5, -120.2);
  { const w = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 10), M(0x8a8478)); w.position.set(9, 0.45, 9); scene.add(w); addSolid(7.9, 10.1, 0, 0.9, 7.9, 10.1); }
  // potence (les pendus y sont déposés)
  box(0.3, 4, 0.3, 0x4a3426, -6, 2, -12, true); box(0.3, 4, 0.3, 0x4a3426, 6, 2, -12, true); box(12.3, 0.3, 0.3, 0x4a3426, 0, 4, -12);
  // lanternes de la place
  const lanternLights = [];
  for (const [x, z] of W.LANTERNS) {
    box(0.15, 2.4, 0.15, 0x2a2018, x, 1.2, z, true);
    const lm = new THREE.MeshLambertMaterial({ color: 0x2b2a28, emissive: 0xffa53a, emissiveIntensity: 0 });
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.3), lm); l.position.set(x, 2.6, z); scene.add(l);
    const pl = new THREE.PointLight(0xffa040, 0, 26, 1.6); pl.position.set(x, 2.5, z); scene.add(pl);
    lanternLights.push({ pl, lm });
  }
  // arbres
  {
    const trunk = new THREE.CylinderGeometry(0.18, 0.28, 2, 6).translate(0, 1, 0);
    const crown = mergeGeos([new THREE.ConeGeometry(2.2, 3.4, 7).translate(0, 3.6, 0), new THREE.ConeGeometry(1.7, 2.8, 7).translate(0, 5.3, 0), new THREE.ConeGeometry(1.1, 2.4, 7).translate(0, 6.8, 0)]);
    const tm = M(0x5a3e28);
    const cm = new THREE.MeshLambertMaterial({ color: 0x3f6b3a, flatShading: true }); cm.userData.base = new THREE.Color(0x3f6b3a); envMats.push(cm);
    const it = new THREE.InstancedMesh(trunk, tm, W.TREES.length), ic = new THREE.InstancedMesh(crown, cm, W.TREES.length);
    it.castShadow = ic.castShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    W.TREES.forEach((t, i) => {
      p.set(t.x, terrainH(t.x, t.z) - 0.1, t.z); q.setFromAxisAngle(up, i); s.set(t.s, t.s * (0.9 + (i % 5) * 0.08), t.s);
      m.compose(p, q, s); it.setMatrixAt(i, m); ic.setMatrixAt(i, m);
    });
    scene.add(it, ic);
  }
  // champs de blé : touffes en plans croisés, découpées (on voit un peu au travers)
  {
    const cv = document.createElement("canvas"); cv.width = 64; cv.height = 128;
    const g = cv.getContext("2d");
    for (let i = 0; i < 26; i++) {
      const x = 2 + Math.random() * 60, top = 6 + Math.random() * 22;
      g.strokeStyle = `hsl(${42 + Math.random() * 10},${55 + Math.random() * 15}%,${45 + Math.random() * 15}%)`;
      g.lineWidth = 1.6 + Math.random() * 1.4; g.beginPath(); g.moveTo(x, 128); g.lineTo(x + (Math.random() - 0.5) * 6, top); g.stroke();
      g.fillStyle = "hsl(44,70%,58%)"; g.beginPath(); g.ellipse(x + (Math.random() - 0.5) * 4, top + 6, 2.6, 8, 0, 0, 7); g.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    const wm = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, color: 0xffffff });
    wm.userData.base = new THREE.Color(0xffffff); envMats.push(wm);
    const pl = (a) => new THREE.PlaneGeometry(1.1, WHEAT_H).translate(0, WHEAT_H / 2, 0).rotateY(a);
    const tuft = mergeGeosUV([pl(0), pl(Math.PI / 3), pl((2 * Math.PI) / 3)]);
    const pts = [];
    let sd = 77; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (const r of W.WHEAT) for (let x = r.x0; x < r.x1; x += 0.55) for (let z = r.z0; z < r.z1; z += 0.55) pts.push([x + (rr() - 0.5) * 0.45, z + (rr() - 0.5) * 0.45, rr()]);
    const im = new THREE.InstancedMesh(tuft, wm, pts.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    pts.forEach(([x, z, k], i) => { p.set(x, terrainH(x, z), z); q.setFromAxisAngle(up, k * 6.28); sc.set(1, 0.9 + k * 0.2, 1); im.setMatrixAt(i, m.compose(p, q, sc)); });
    im.castShadow = false; scene.add(im);
  }
  const TGRID = new Map();
  W.TREES.forEach((t) => { const k = Math.floor(t.x / 8) + "," + Math.floor(t.z / 8); if (!TGRID.has(k)) TGRID.set(k, []); TGRID.get(k).push(t); });

  // ---------------- AVATARS ----------------
  const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  function avMat(c) { const m = new THREE.MeshLambertMaterial({ color: c, flatShading: true }); m.userData.base = new THREE.Color(c); return m; }
  function addP(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; p.add(m); return m; }
  function G(x = 0, y = 0, z = 0, p) { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; }
  function buildVillager(color) {
    const g = G(), mats = [];
    const mk = (c) => { const m = avMat(c); mats.push(m); return m; };
    const skin = mk(0xe0b08a), pants = mk(0x474a5c), shoe = mk(0x2a211a), tm = mk(color), hm = mk(new THREE.Color(color).multiplyScalar(0.55).getHex()), hair = mk(0x4a3222), dark = mk(0x1a1410);
    const P = { legs: [], arms: [], mats };
    for (const s of [-1, 1]) {
      const hip = G(s * 0.11, 0.86, 0, g);
      addP(hip, new THREE.CylinderGeometry(0.08, 0.065, 0.8, 7), pants, 0, -0.4, 0);
      addP(hip, new THREE.BoxGeometry(0.13, 0.09, 0.24), shoe, 0, -0.82, 0.04);
      hip.userData = { base: 0, s }; P.legs.push(hip);
    }
    addP(g, lathe([[0, 0.6], [0.3, 0.62], [0.33, 0.8], [0.29, 1.04], [0.3, 1.24], [0.35, 1.37], [0.22, 1.48], [0.07, 1.53]], 8), tm);
    addP(g, new THREE.TorusGeometry(0.3, 0.035, 4, 8), dark, 0, 0.97, 0, Math.PI / 2);
    const head = G(0, 1.71, 0, g); P.head = head;
    addP(head, new THREE.IcosahedronGeometry(0.17, 1), skin).scale.set(1, 1.12, 1);
    addP(head, new THREE.ConeGeometry(0.035, 0.09, 4), skin, 0, -0.01, 0.19, Math.PI / 2);
    addP(head, new THREE.SphereGeometry(0.185, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, 0.02, -0.01);
    addP(head, new THREE.CylinderGeometry(0.29, 0.3, 0.025, 10), hm, 0, 0.13, 0);
    addP(head, new THREE.ConeGeometry(0.16, 0.26, 8), hm, 0, 0.26, 0);
    for (const s of [-1, 1]) {
      const sh = G(s * 0.36, 1.37, 0, g); sh.rotation.z = s * 0.08;
      addP(sh, new THREE.CylinderGeometry(0.07, 0.062, 0.36, 7), tm, 0, -0.18, 0);
      const el = G(0, -0.36, 0, sh); el.rotation.x = -0.15;
      addP(el, new THREE.CylinderGeometry(0.06, 0.052, 0.3, 7), skin, 0, -0.15, 0);
      sh.userData = { base: 0, s }; P.arms.push(sh);
    }
    g.userData = P; return g;
  }
  function buildWolf() {
    const g = G(), mats = [];
    const mk = (c, o) => { const m = avMat(c); if (o) Object.assign(m, o); mats.push(m); return m; };
    const fur = mk(0x51443b), fur2 = mk(0x86705c), claw = mk(0xe0d8c6), eye = mk(0xffd23a, { emissive: new THREE.Color(0xffb000), emissiveIntensity: 2 }), dark = mk(0x14100e);
    const P = { legs: [], arms: [], mats };
    for (const s of [-1, 1]) {
      const hip = G(s * 0.2, 1.02, -0.05, g);
      const th = G(0, 0, 0, hip); th.rotation.x = -0.5;
      addP(th, new THREE.CylinderGeometry(0.15, 0.1, 0.5, 7), fur, 0, -0.25, 0);
      const kn = G(0, -0.5, 0, th); kn.rotation.x = 1.05;
      addP(kn, new THREE.CylinderGeometry(0.09, 0.065, 0.42, 7), fur, 0, -0.21, 0);
      const an = G(0, -0.42, 0, kn); an.rotation.x = -0.55;
      addP(an, new THREE.CylinderGeometry(0.065, 0.05, 0.2, 6), fur, 0, -0.1, 0);
      addP(an, new THREE.BoxGeometry(0.15, 0.06, 0.26), fur2, 0, -0.2, 0.07);
      hip.userData = { base: 0, s }; P.legs.push(hip);
    }
    const body = G(0, 1.0, 0, g); body.rotation.x = 0.38;
    addP(body, lathe([[0, -0.05], [0.28, 0], [0.33, 0.15], [0.4, 0.38], [0.5, 0.62], [0.52, 0.76], [0.38, 0.9], [0.15, 0.97]], 9), fur).scale.z = 0.78;
    addP(body, new THREE.IcosahedronGeometry(0.3, 1), fur2, 0, 0.55, 0.2).scale.set(1.1, 1, 0.5);
    for (const [x, y, z, rx, rz] of [[0, 0.35, -0.33, -1.1, 0], [0, 0.58, -0.36, -1, 0], [0, 0.8, -0.28, -0.8, 0], [0.46, 0.8, 0, 0, -0.7], [-0.46, 0.8, 0, 0, 0.7]]) addP(body, new THREE.ConeGeometry(0.08, 0.28, 4), fur, x, y, z, rx, 0, rz);
    for (const s of [-1, 1]) {
      const sh = G(s * 0.52, 0.72, 0.05, body); sh.rotation.set(-0.58, 0, s * 0.12);
      addP(sh, new THREE.CylinderGeometry(0.12, 0.09, 0.5, 7), fur, 0, -0.25, 0);
      const el = G(0, -0.5, 0, sh); el.rotation.x = -0.45;
      addP(el, new THREE.CylinderGeometry(0.09, 0.065, 0.48, 7), fur, 0, -0.24, 0);
      for (const k of [-1.5, -0.5, 0.5, 1.5]) addP(el, new THREE.ConeGeometry(0.02, 0.15, 4), claw, k * 0.04, -0.6, 0.04, Math.PI + 0.25);
      sh.userData = { base: -0.58, s }; P.arms.push(sh);
    }
    const head = G(0, 0.98, 0.12, body); head.rotation.x = -0.3; P.head = head;
    addP(head, new THREE.IcosahedronGeometry(0.21, 1), fur).scale.set(1, 0.9, 1.05);
    addP(head, new THREE.CylinderGeometry(0.075, 0.13, 0.34, 6), fur, 0, -0.04, 0.27, Math.PI / 2);
    addP(head, new THREE.IcosahedronGeometry(0.045, 0), dark, 0, -0.01, 0.45);
    for (const s of [-1, 1]) {
      addP(head, new THREE.IcosahedronGeometry(0.032, 0), eye, s * 0.09, 0.06, 0.17);
      addP(head, new THREE.ConeGeometry(0.07, 0.22, 4), fur, s * 0.13, 0.22, -0.03, -0.15, 0, -s * 0.3);
    }
    const tail = G(0, 0.02, -0.3, body); tail.rotation.x = -2.3;
    addP(tail, new THREE.CylinderGeometry(0.09, 0.06, 0.32, 6), fur, 0, 0.16, 0);
    addP(tail, new THREE.ConeGeometry(0.07, 0.36, 6), fur, 0, 0.5, 0);
    g.scale.setScalar(1.05);
    g.userData = P; return g;
  }
  function animate(model, phase, amp) {
    const P = model.userData;
    for (const l of P.legs) l.rotation.x = l.userData.base + Math.sin(phase) * amp * 0.7 * l.userData.s;
    for (const a of P.arms) a.rotation.x = a.userData.base - Math.sin(phase) * amp * 0.6 * a.userData.s;
  }

  // ---------------- ÉTAT LOCAL ----------------
  const P = { x: 0, y: 0, z: 6, vy: 0, yaw: 0, pitch: 0, ground: true, apex: 0, hv: new THREE.Vector2(), take: 0, st: 1, wind: 0, hp: 100, crouch: false, climb: false, kb: 0, kbv: new THREE.Vector2(), frozenUntil: 0 };
  let st = null;           // état partagé (phase, rôles…)
  let posData = {};        // positions des autres
  let deadData = {};       // morts
  let votesData = {};      // votes
  const others = new Map(); // id -> { group, vil, wolf, corpse, snaps:[], phase }
  const keys = {};
  let testFly = false, testStam = false, menuOpen = false;
  let locked = false, cry = false, charging = 0, lastQuick = 0, lastPhase = null, lastSend = 0, voteOpen = false, voteDismissed = false;

  const players = () => ctx.getPlayers() || {};
  const roster = () => (st && st.roster) || {};
  const myRole = () => (st && st.roles && st.roles[me]) || null;
  const running = () => st && st.phase && !['lobby', 'end'].includes(st.phase);
  const isDead = (id) => !!(deadData && deadData[id]) || (running() && st.roster && !st.roster[id]);
  const inGame = () => st && st.phase && st.phase !== "lobby" && roster()[me];
  const wolfForm = (id) => st && ["transform", "night"].includes(st.phase) && st.roles && st.roles[id] === "w" && !isDead(id);
  const amWolfForm = () => wolfForm(me);
  const amGhost = () => inGame() && isDead(me);
  const colorOf = (id) => (roster()[id] && roster()[id].color) || (players()[id] && players()[id].color) || "#c8463a";
  const nameOf = (id) => (roster()[id] && roster()[id].name) || (players()[id] && players()[id].name) || "?";

  function toast(t, ms = 3500) {
    const el = $("lg-toast"); el.innerHTML = t; el.style.display = "block";
    clearTimeout(toast.t); toast.t = setTimeout(() => { el.style.display = "none"; }, ms);
  }

  // ---------------- PHYSIQUE ----------------
  function groundAt(x, z, feet) {
    let g = terrainH(x, z);
    for (const s of solids) if (!s.off && x > s.x0 - 0.2 && x < s.x1 + 0.2 && z > s.z0 - 0.2 && z < s.z1 + 0.2 && s.y1 <= feet + 0.45 && s.y1 > g) g = s.y1;
    return g;
  }
  function collide() {
    const r = 0.35, feet = P.y, head = P.y + (P.crouch ? 1.2 : amWolfForm() ? 2.3 : 1.75);
    for (const s of solids) {
      if (s.off || s.y1 <= feet + 0.45 || s.y0 >= head) continue;
      const cx = clamp(P.x, s.x0, s.x1), cz = clamp(P.z, s.z0, s.z1), dx = P.x - cx, dz = P.z - cz, d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-4) { P.x = cx + (dx / d) * r; P.z = cz + (dz / d) * r; }
        else {
          const o = [[P.x - s.x0, -1, 0], [s.x1 - P.x, 1, 0], [P.z - s.z0, 0, -1], [s.z1 - P.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
          if (o[1]) P.x = o[1] < 0 ? s.x0 - r : s.x1 + r; else P.z = o[2] < 0 ? s.z0 - r : s.z1 + r;
        }
      }
    }
    const gx = Math.floor(P.x / 8), gz = Math.floor(P.z / 8);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of TGRID.get(gx + i + "," + (gz + j)) || []) {
      const dx = P.x - t.x, dz = P.z - t.z, d = Math.hypot(dx, dz), m = r + 0.3 * t.s;
      if (d < m && d > 1e-4 && P.y < terrainH(t.x, t.z) + 3) { P.x = t.x + (dx / d) * m; P.z = t.z + (dz / d) * m; }
    }
    P.x = clamp(P.x, -HALF + 0.5, HALF - 0.5); P.z = clamp(P.z, -HALF + 0.5, HALF - 0.5);
  }
  const fallDmg = (h) => (h <= 2.4 ? 0 : Math.min(50, Math.round(((h - 2.4) / 7.6) * 50)));
  function land(fall, inWater) {
    if (fall < 0.3) return;
    const immune = amWolfForm() || (st && st.roles && st.roles[me] === "w") || !inGame();
    const dmg = immune || inWater ? 0 : fallDmg(fall);
    $("lg-fall").textContent = `${fall.toFixed(1).replace(".", ",")} m → ${dmg} PV`;
    if (dmg) hurt(dmg, "chute");
  }
  function hurt(dmg, by) {
    if (!inGame() || isDead(me)) return;
    P.hp = Math.max(0, P.hp - dmg);
    if (P.hp <= 0) {
      ctx.setData(`dead/${me}`, { by, x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), day: st.day || 1 });
      toast(by === "chute" ? "Tu es mort de ta chute." : "Tu as été dévoré.", 5000);
    }
  }
  function teleport(x, z) { P.x = x; P.z = z; P.y = Math.max(groundAt(x, z, 999), WATER - 1.3); P.vy = 0; P.ground = true; P.apex = P.y; P.climb = false; }
  function spawnSpot(rad = 8) {
    const ids = Object.keys(roster()).sort();
    const i = Math.max(0, ids.indexOf(me)), n = Math.max(1, ids.length);
    const a = (i / n) * Math.PI * 2;
    return [Math.sin(a) * rad, Math.cos(a) * rad, a];
  }

  function step(dt) {
    const t = performance.now() / 1000;
    const ghost = amGhost();
    const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const str = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const sinY = Math.sin(P.yaw), cosY = Math.cos(P.yaw);
    let mx = -sinY * fwd + cosY * str, mz = -cosY * fwd - sinY * str;
    const ml = Math.hypot(mx, mz); if (ml) { mx /= ml; mz /= ml; }
    const frozen = (t < P.frozenUntil || (st && ["dawn", "dusk", "vote"].includes(st.phase) && inGame())) && !testFly;

    if (ghost || testFly) { // fantôme ou vol libre du mode test : traverse les murs
      const sp = keys.ShiftLeft || keys.ShiftRight ? 22 : 11;
      P.x = clamp(P.x + mx * sp * dt, -HALF, HALF); P.z = clamp(P.z + mz * sp * dt, -HALF, HALF);
      P.y = clamp(P.y + ((keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0)) * sp * dt, terrainH(P.x, P.z) - 1, 120);
      P.hv.set(mx * sp, mz * sp);
      return;
    }
    if (frozen) { P.hv.set(0, 0); mx = mz = 0; }
    const wolf = amWolfForm();
    P.crouch = !!keys.KeyC && !frozen;
    const g0 = groundAt(P.x, P.z, P.y);
    const swim = WATER - terrainH(P.x, P.z) > 0.9 && P.y <= WATER - 1.1 && g0 < WATER - 0.9;

    P.climb = false;
    if (ml && !frozen) for (const L of ladders) {
      const rx = P.x - L.x, rz = P.z - L.z, a = rx * L.nx + rz * L.nz, b = Math.abs(rx * -L.nz + rz * L.nx);
      if (a > -0.1 && a < 1 && b < 0.55 && P.y >= L.y0 - 0.3 && P.y < L.y1 && mx * -L.nx + mz * -L.nz > 0.3) {
        P.climb = true; P.y += SPEED.ladder * dt; P.vy = 0; P.ground = false; P.apex = P.y; P.hv.set(0, 0);
        if (P.y >= L.y1 - 0.05) { P.x = L.x - L.nx * L.inset; P.z = L.z - L.nz * L.inset; P.y = L.y1 + 0.02; P.ground = true; }
        break;
      }
    }
    const moving = ml > 0, wantSprint = (keys.ShiftLeft || keys.ShiftRight) && moving && !P.crouch && !swim;
    let speed;
    if (swim) speed = SPEED.swim;
    else if (P.crouch) speed = SPEED.crouch;
    else if (wolf) {
      if (P.wind > 0) { P.wind -= dt; speed = P.wind > SPEED.wRec - SPEED.wWindDur ? SPEED.wWindSpeed : SPEED.wWalk; P.st = clamp(P.st + dt / SPEED.wRec); }
      else if (wantSprint && P.st > 0) { speed = SPEED.wSprint; P.st -= dt / SPEED.wSprintDur; if (P.st <= 0) { P.st = 0; P.wind = SPEED.wRec; } }
      else { speed = SPEED.wWalk; P.st = clamp(P.st + dt / SPEED.wRec); }
      if (charging > 0) speed = Math.min(speed, SPEED.chargeSpeed);
    } else {
      if (wantSprint && P.st > 0) { speed = SPEED.sprint; P.st = Math.max(0, P.st - dt / SPEED.sprintDur); }
      else { speed = SPEED.walk; P.st = clamp(P.st + dt / (moving ? SPEED.recWalk : SPEED.recIdle)); }
    }
    if (testStam) { P.st = 1; P.wind = 0; }
    if (P.climb) { /* déjà géré */ }
    else if (swim) {
      P.hv.set(mx * speed, mz * speed); P.y += (WATER - 1.3 - P.y) * Math.min(1, dt * 6); P.vy = 0; P.ground = false; P.apex = P.y;
      if (keys.Space && WATER - 1.3 - P.y < 0.2) { P.vy = 4; P.y += 0.05; }
    } else if (P.ground) {
      P.hv.set(mx * speed, mz * speed);
      if (keys.Space && !P.crouch && !frozen) { P.vy = Math.sqrt(2 * GRAV * JUMP_H); P.ground = false; P.take = P.hv.length(); P.apex = P.y; }
    } else if (ml) { const s = Math.max(P.take, P.hv.length()); P.hv.set(mx * s, mz * s); }
    if (P.kb > 0) { P.kb -= dt; P.hv.add(P.kbv); }
    if (!P.climb) {
      const nx = P.x + P.hv.x * dt, nz = P.z + P.hv.y * dt, d = Math.hypot(nx - P.x, nz - P.z);
      const rise = terrainH(nx, nz) - terrainH(P.x, P.z);
      if (!(P.ground && d > 0 && rise / d > 1.73 && terrainH(nx, nz) > P.y - 0.05)) { P.x = nx; P.z = nz; }
      collide();
    }
    if (!P.climb && !swim) {
      const g = groundAt(P.x, P.z, P.y);
      if (P.ground) {
        if (g < P.y - 0.45) { P.ground = false; P.apex = P.y; P.vy = 0; P.take = P.hv.length(); }
        else P.y = g;
      }
      if (!P.ground) {
        P.vy -= GRAV * dt; P.y += P.vy * dt; P.apex = Math.max(P.apex, P.y);
        if (P.y <= g) { land(P.apex - g, WATER - g > 0.9); P.y = g; P.vy = 0; P.ground = true; }
        else if (P.y <= WATER - 1.1 && WATER - g > 0.9) { land(P.apex - P.y, true); P.vy = 0; }
      }
    }
  }

  // ---------------- ATTAQUES DES LOUPS ----------------
  const eyePos = () => new THREE.Vector3(P.x, P.y + (amWolfForm() ? EYE_W : P.crouch ? EYE_C : EYE), P.z);
  const aimDir = () => new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  function canAttack() { return amWolfForm() && !isDead(me) && st && (st.phase === "night" || st.phase === "transform"); }
  function targetsVisible() {
    const out = [];
    for (const [id, o] of others) {
      if (!roster()[id] || isDead(id) || st.roles[id] === "w" || !o.cur) continue;
      out.push({ id, x: o.cur.x, y: o.cur.y, z: o.cur.z, c: o.cur.c });
    }
    return out;
  }
  function sendHit(id, dmg, kx, kz) {
    const k = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    ctx.setData(`hits/${id}/${k}`, { by: me, dmg, kx: +kx.toFixed(2), kz: +kz.toFixed(2) });
  }
  function quickAttack() {
    const t = performance.now() / 1000;
    if (!canAttack() || t - lastQuick < ATTACK.quickCd) return;
    lastQuick = t;
    const e = eyePos(), dir = aimDir();
    let hit = 0;
    for (const v of targetsVisible()) {
      const chest = new THREE.Vector3(v.x, v.y + (v.c ? 0.7 : 1.1), v.z), to = chest.clone().sub(e), d = to.length();
      if (d > ATTACK.quickRange + 0.35) continue;
      const hor = Math.atan2(to.x, to.z) - Math.atan2(dir.x, dir.z), dh = Math.abs(Math.atan2(Math.sin(hor), Math.cos(hor)));
      const vert = Math.abs(Math.asin(clamp(to.y / d, -1, 1)) - P.pitch);
      if (dh <= ATTACK.quickHalfAngle && vert <= ATTACK.quickVert + 0.35) { sendHit(v.id, ATTACK.quickDmg, 0, 0); hit++; }
    }
    toast(hit ? "Touché" : "Dans le vide", 700);
  }
  function chargedAttack() {
    if (!canAttack()) return;
    const e = eyePos(), dir = aimDir();
    let best = null;
    for (const v of targetsVisible()) {
      for (const hgt of [0.4, 0.9, 1.4, v.c ? 1.0 : 1.65]) {
        const p = new THREE.Vector3(v.x, v.y + hgt, v.z), rel = p.clone().sub(e), along = rel.dot(dir);
        if (along < 0 || along > ATTACK.chargedLen) continue;
        const perp = rel.clone().sub(dir.clone().multiplyScalar(along)).length();
        if (perp <= ATTACK.chargedRadius + 0.3 && (!best || along < best.along)) best = { v, along };
      }
    }
    if (best) {
      const kx = Math.sign(dir.x) * Math.abs(dir.x) * 9, kz = Math.sign(dir.z) * Math.abs(dir.z) * 9;
      sendHit(best.v.id, ATTACK.chargedDmg, kx, kz); toast("Coup chargé : touché", 900);
    } else toast("Coup chargé dans le vide", 900);
  }

  // ---------------- VOCAL DE PROXIMITÉ ----------------
  let actx = null, master = null, workletOk = false, micStream = null, micTrack = null, micAn = null, micGate = null, gateOpen = false, gateHold = 0;
  let threshold = (() => { try { return +localStorage.getItem("lg_mic_th") || 0.02; } catch { return 0.02; } })();
  const peers = new Map(); // id -> { pc, tr, audio, src, ps, lp, g, pan, pend:[] , remoteSet }
  async function ensureAudio() {
    if (actx) { if (actx.state === "suspended") actx.resume().catch(() => {}); return; }
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain(); master.gain.value = settings.vol; master.connect(actx.destination);
    try {
      const url = URL.createObjectURL(new Blob([PITCH_WORKLET], { type: "application/javascript" }));
      await actx.audioWorklet.addModule(url); workletOk = true;
    } catch (e) { workletOk = false; }
    for (const [id, p] of peers) if (p.stream && !p.src) attachRemote(id, p.stream);
  }
  async function enableMic() {
    await ensureAudio();
    if (micTrack) return true;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } });
    } catch (e) { toast("Micro refusé : tu entendras les autres sans pouvoir parler.", 5000); return false; }
    const src = actx.createMediaStreamSource(micStream);
    micAn = actx.createAnalyser(); micAn.fftSize = 1024;
    micGate = actx.createGain(); micGate.gain.value = 0;
    const dest = actx.createMediaStreamDestination();
    src.connect(micAn); src.connect(micGate); micGate.connect(dest);
    micTrack = dest.stream.getAudioTracks()[0];
    for (const p of peers.values()) if (p.tr) p.tr.sender.replaceTrack(micTrack).catch(() => {});
    return true;
  }
  const micBuf = new Float32Array(1024);
  function micLevel() {
    if (!micAn) return 0;
    micAn.getFloatTimeDomainData(micBuf);
    let s = 0; for (let i = 0; i < micBuf.length; i++) s += micBuf[i] * micBuf[i];
    return Math.sqrt(s / micBuf.length);
  }
  function updateGate(dt) {
    if (!micGate) return 0;
    const lv = micLevel();
    if (lv > threshold) { gateOpen = true; gateHold = 0.3; } else if ((gateHold -= dt) <= 0) gateOpen = false;
    micGate.gain.setTargetAtTime(gateOpen ? 1 : 0, actx.currentTime, gateOpen ? 0.01 : 0.08);
    return lv;
  }
  function rtcSend(to, msg) {
    const k = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    ctx.setData(`rtc/${to}/${k}`, { ...msg, f: me });
  }
  function closePeer(id) {
    const p = peers.get(id); if (!p) return;
    try { p.pc.close(); } catch {}
    try { p.audio && (p.audio.srcObject = null); } catch {}
    try { p.src && p.src.disconnect(); p.pan && p.pan.disconnect(); } catch {}
    peers.delete(id);
  }
  function makePeer(id, initiator) {
    closePeer(id);
    const pc = new RTCPeerConnection({ iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }] });
    const p = { pc, tr: null, pend: [], remoteSet: false, stream: null };
    peers.set(id, p);
    pc.onicecandidate = (e) => { if (e.candidate) rtcSend(id, { t: "c", c: e.candidate.toJSON() }); };
    pc.ontrack = (e) => { p.stream = e.streams[0] || new MediaStream([e.track]); attachRemote(id, p.stream); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" && me < id && peers.get(id) === p) setTimeout(() => { if (peers.get(id) === p) offerTo(id); }, 1500);
    };
    if (initiator) {
      p.tr = pc.addTransceiver("audio", { direction: "sendrecv" });
      if (micTrack) p.tr.sender.replaceTrack(micTrack).catch(() => {});
    }
    return p;
  }
  async function offerTo(id) {
    const p = makePeer(id, true);
    try { const o = await p.pc.createOffer(); await p.pc.setLocalDescription(o); rtcSend(id, { t: "o", sdp: o.sdp }); } catch (e) {}
  }
  async function onRtc(msg) {
    const id = msg.f; if (!id || id === me) return;
    if (msg.t === "hello") { if (me < id) offerTo(id); return; }
    if (msg.t === "o") {
      const p = makePeer(id, false);
      try {
        await p.pc.setRemoteDescription({ type: "offer", sdp: msg.sdp }); p.remoteSet = true;
        p.tr = p.pc.getTransceivers()[0];
        if (p.tr) { p.tr.direction = "sendrecv"; if (micTrack) p.tr.sender.replaceTrack(micTrack).catch(() => {}); }
        const a = await p.pc.createAnswer(); await p.pc.setLocalDescription(a);
        rtcSend(id, { t: "a", sdp: a.sdp });
        for (const c of p.pend.splice(0)) p.pc.addIceCandidate(c).catch(() => {});
      } catch (e) {}
      return;
    }
    const p = peers.get(id); if (!p) return;
    if (msg.t === "a") {
      try { await p.pc.setRemoteDescription({ type: "answer", sdp: msg.sdp }); p.remoteSet = true; for (const c of p.pend.splice(0)) p.pc.addIceCandidate(c).catch(() => {}); } catch (e) {}
    } else if (msg.t === "c") {
      if (p.remoteSet) p.pc.addIceCandidate(msg.c).catch(() => {}); else p.pend.push(msg.c);
    }
  }
  function attachRemote(id, stream) {
    const p = peers.get(id); if (!p || !actx) return;
    if (!p.audio) { p.audio = new Audio(); p.audio.muted = true; }
    p.audio.srcObject = stream; p.audio.play().catch(() => {});
    try { p.src && p.src.disconnect(); } catch {}
    p.src = actx.createMediaStreamSource(stream);
    p.ps = workletOk ? new AudioWorkletNode(actx, "lg-pitch") : actx.createGain();
    p.lp = actx.createBiquadFilter(); p.lp.type = "lowpass"; p.lp.frequency.value = 20000;
    p.g = actx.createGain(); p.g.gain.value = 0;
    p.pan = actx.createPanner(); p.pan.panningModel = "HRTF"; p.pan.distanceModel = "linear"; p.pan.rolloffFactor = 0; p.pan.refDistance = 1; p.pan.maxDistance = 10000;
    p.src.connect(p.ps); p.ps.connect(p.lp); p.lp.connect(p.g); p.g.connect(p.pan); p.pan.connect(master);
  }
  function syncPeers() {
    const ids = Object.keys(players()).filter((id) => id !== me);
    for (const id of ids) if (!peers.has(id) && me < id) offerTo(id);
    for (const id of [...peers.keys()]) if (!ids.includes(id)) closePeer(id);
  }
  function wallBetween(ax, az, bx, bz) {
    for (const b of blockers) {
      if (b.off) continue;
      let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; let ok = true;
      for (const [p, d, lo, hi] of [[ax, dx, b.x0, b.x1], [az, dz, b.z0, b.z1]]) {
        if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { ok = false; break; } }
        else { let u0 = (lo - p) / d, u1 = (hi - p) / d; if (u0 > u1) [u0, u1] = [u1, u0]; t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) { ok = false; break; } }
      }
      if (ok) return true;
    }
    return false;
  }
  function updateVoices() {
    if (!actx) return;
    const L = actx.listener, e = eyePos(), d = aimDir(), tt = actx.currentTime;
    if (L.positionX) { L.positionX.value = e.x; L.positionY.value = e.y; L.positionZ.value = e.z; L.forwardX.value = d.x; L.forwardY.value = d.y; L.forwardZ.value = d.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else { L.setPosition(e.x, e.y, e.z); L.setOrientation(d.x, d.y, d.z, 0, 1, 0); }
    const iAmDead = inGame() && isDead(me);
    for (const [id, p] of peers) {
      if (!p.g) continue;
      const o = others.get(id), c = o && o.cur;
      let gain = 0, lp = 20000, ratio = 1;
      const theyDead = inGame() && isDead(id);
      if (!c) gain = 0;
      else if (theyDead && !iAmDead) gain = 0;
      else if (iAmDead) gain = 0.85;
      else if (st && ['vote', 'hang'].includes(st.phase) && inGame()) gain = 1;
      else {
        const dist = Math.hypot(c.x - P.x, (c.y - P.y) * 0.5, c.z - P.z), Rr = c.cry ? VOICE.cryRadius : VOICE.radius;
        gain = dist > Rr ? 0 : dist < 2 ? 1 : 1 - 0.5 * ((dist - 2) / (Rr - 2));
        if (dist > Rr - 1.5 && dist <= Rr) gain *= (Rr - dist) / 1.5;
        if (gain > 0 && wallBetween(P.x, P.z, c.x, c.z)) { gain *= 0.5; lp = 800; }
      }
      if (wolfForm(id)) ratio = VOICE.wolfRatio;
      p.g.gain.setTargetAtTime(gain, tt, 0.05);
      p.lp.frequency.setTargetAtTime(lp, tt, 0.05);
      if (workletOk && p.ps.parameters) p.ps.parameters.get("ratio").setValueAtTime(ratio, tt);
      if (c) {
        if (p.pan.positionX) { p.pan.positionX.value = c.x; p.pan.positionY.value = c.y + 1.6; p.pan.positionZ.value = c.z; }
        else p.pan.setPosition(c.x, c.y + 1.6, c.z);
      }
    }
  }

  // ---------------- AUTRES JOUEURS ----------------
  function ensureOther(id) {
    if (others.has(id)) return others.get(id);
    const group = new THREE.Group(), vil = buildVillager(colorOf(id)), wolf = buildWolf();
    wolf.visible = false; group.add(vil, wolf); scene.add(group);
    const corpse = buildVillager(colorOf(id)); corpse.rotation.z = Math.PI / 2; corpse.visible = false; scene.add(corpse);
    const o = { group, vil, wolf, corpse, snaps: [], cur: null, phase: 0 };
    markEyes(o); others.set(id, o); return o;
  }
  function removeOther(id) {
    const o = others.get(id); if (!o) return;
    scene.remove(o.group); scene.remove(o.corpse); others.delete(id);
  }
  function onPos(data) {
    posData = data || {};
    const tnow = performance.now();
    for (const [id, v] of Object.entries(posData)) {
      if (id === me || !v) continue;
      const o = ensureOther(id);
      const last = o.snaps[o.snaps.length - 1];
      if (last && last.t === v.t) continue;
      o.snaps.push({ ...v, rt: tnow }); if (o.snaps.length > 4) o.snaps.shift();
    }
    for (const id of [...others.keys()]) if (!posData[id]) removeOther(id);
  }
  function renderOthers(dt) {
    const tnow = performance.now() - 120;
    const iAmDead = inGame() && isDead(me);
    const wolfVision = amWolfForm();
    for (const [id, o] of others) {
      const s = o.snaps; if (!s.length) continue;
      let a = s[0], b = s[s.length - 1];
      for (let i = 0; i < s.length - 1; i++) if (s[i].rt <= tnow && s[i + 1].rt >= tnow) { a = s[i]; b = s[i + 1]; }
      const k = b.rt === a.rt ? 1 : clamp((tnow - a.rt) / (b.rt - a.rt));
      const prev = o.cur;
      let dy = b.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      o.cur = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + dy * k, c: b.c, cry: b.cry };
      const sp = prev ? Math.hypot(o.cur.x - prev.x, o.cur.z - prev.z) / Math.max(dt, 1e-3) : 0;
      o.phase += sp * dt * 3.2;
      const dead = inGame() && isDead(id);
      const showLiving = !dead;
      const showGhost = dead && iAmDead;
      o.group.visible = showLiving || showGhost;
      o.group.position.set(o.cur.x, o.cur.y, o.cur.z); o.group.rotation.y = o.cur.yaw + Math.PI;
      const wf = wolfForm(id);
      o.vil.visible = !wf; o.wolf.visible = wf;
      o.vil.scale.y = o.cur.c ? 0.72 : 1;
      const model = wf ? o.wolf : o.vil;
      animate(model, o.phase, clamp(sp / 8, 0, 1));
      const ghostLook = showGhost;
      for (const m of [...o.vil.userData.mats, ...o.wolf.userData.mats]) {
        m.transparent = ghostLook; m.opacity = ghostLook ? 0.35 : 1;
        if (wolfVision && !wf && !dead) { m.color.set(0xd02020); m.emissive.set(0x601010); }
        else { m.color.copy(m.userData.base); if (!m.userData.keepEm) m.emissive.set(0x000000); }
      }
      // cadavre visible des vivants
      const dd = deadData && deadData[id];
      o.corpse.visible = !!dd && inGame();
      if (dd) {
        if (dd.by === "vote") { const i = Object.keys(deadData).filter((k) => deadData[k].by === "vote").indexOf(id); o.corpse.position.set(-4.5 + i * 1.5, 0.15, -12.6); }
        else o.corpse.position.set(dd.x, terrainH(dd.x, dd.z) > WATER ? groundAt(dd.x, dd.z, dd.y + 1) + 0.15 : WATER + 0.1, dd.z);
      }
    }
  }
  // mémorise l'émissive d'origine des yeux du loup
  function markEyes(o) { for (const m of o.wolf.userData.mats) if (m.emissiveIntensity >= 2) m.userData.keepEm = true; }

  // ---------------- AMBIANCE JOUR / NUIT ----------------
  let lookKey = "";
  function applyLook() {
    const night = st && ["transform", "night"].includes(st.phase) && inGame();
    const wolfV = amWolfForm();
    const key = (night ? "n" : "d") + (wolfV ? "w" : "");
    if (key === lookKey) return; lookKey = key;
    for (const m of envMats) {
      if (wolfV) { const c = m.userData.base, l = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; m.color.setRGB(l, l, l); }
      else m.color.copy(m.userData.base);
    }
    terrainGeo.setAttribute("color", wolfV ? terrainGrey : terrainCol);
    if (wolfV) {
      scene.background.set(SKY.wolf); scene.fog.color.set(SKY.wolf); scene.fog.near = 40; scene.fog.far = 160;
      hemi.color.set(0xffffff); hemi.groundColor.set(0x777777); hemi.intensity = 1.1; sun.intensity = 0.6; sun.color.set(0xffffff);
    } else if (night) {
      scene.background.set(SKY.night); scene.fog.color.set(SKY.night); scene.fog.near = 6; scene.fog.far = 60;
      hemi.color.set(0x6a7fb8); hemi.groundColor.set(0x1a1f14); hemi.intensity = 0.35; sun.intensity = 0.35; sun.color.set(0x9fb4ff);
    } else {
      scene.background.set(SKY.day); scene.fog.color.set(SKY.day); scene.fog.near = 90; scene.fog.far = 420;
      hemi.color.set(0xe6f0ff); hemi.groundColor.set(0x6a6048); hemi.intensity = 1.4; sun.intensity = 2.2; sun.color.set(0xfff2dc);
    }
    for (const l of lanternLights) { l.pl.intensity = night ? 30 : 0; l.lm.emissiveIntensity = night ? 1.5 : 0; }
  }

  // ---------------- PHASES (hôte) ----------------
  const durs = () => (st && st.short ? DUR.short : DUR.normal);
  function nextPhase() {
    if (!ctx.isHost() || !st || !st.phase || ["lobby", "end"].includes(st.phase)) return;
    if (now() < st.phaseEnd) return;
    const d = durs(), p = st.phase;
    const go = (phase, extra = {}) => ctx.updateData("state", { phase, phaseEnd: now() + d[phase] * 1000, ...extra });
    if (p === "dawn") {
      if (checkWin()) return;
      go(st.day > 1 ? "vote" : "day");
    } else if (p === "vote") {
      const tally = {};
      for (const [voter, target] of Object.entries(votesData || {})) if (!isDead(voter) && roster()[target] && !isDead(target)) tally[target] = (tally[target] || 0) + 1;
      const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
      let hanged = null;
      if (sorted.length && (sorted.length === 1 || sorted[0][1] > sorted[1][1])) hanged = sorted[0][0];
      if (hanged) ctx.setData(`dead/${hanged}`, { by: "vote", day: st.day });
      go("hang", { hanged: hanged ? { id: hanged, camp: st.roles[hanged] } : { id: null } });
      ctx.removeData("votes");
    } else if (p === "hang") {
      if (checkWin()) return;
      go("day");
    } else if (p === "day") go("dusk");
    else if (p === "dusk") go("transform");
    else if (p === "transform") go("night");
    else if (p === "night") go("dawn", { day: (st.day || 1) + 1 });
  }
  function checkWin() {
    if (!ctx.isHost() || !st || !st.roles || !running()) return false;
    if (st.test && !checkWin.force) return false;
    const ids = Object.keys(st.roster || {});
    const aliveW = ids.filter((id) => st.roles[id] === "w" && !isDead(id)).length;
    const aliveV = ids.filter((id) => st.roles[id] !== "w" && !isDead(id)).length;
    let winner = null;
    if (aliveW === 0) winner = "v"; else if (aliveV === 0) winner = "w";
    if (!winner) return false;
    ctx.updateData("state", { phase: "end", phaseEnd: now(), winner });
    try {
      ctx.publishScore?.(st.matchId, ids.map((id) => {
        const won = (winner === "w") === (st.roles[id] === "w");
        return { name: st.roster[id].name, color: st.roster[id].color, pts: won ? 1 : 0, wins: won ? 1 : 0, games: 1 };
      }), { title: winner === "w" ? "🐺 Victoire des loups" : "🏡 Victoire du village", scoreLabel: "Village, forêt et montagne", detail: `Jour ${st.day}`, sortValue: Date.now() });
    } catch {}
    return true;
  }
  function defaultWolves(n) { return n <= 6 ? 1 : n <= 9 ? 2 : 2; }
  function startGame(nW, short) {
    const pl = players(), ids = Object.keys(pl);
    const shuffled = ids.slice().sort(() => Math.random() - 0.5);
    const roles = {}, rosterO = {};
    ids.forEach((id) => { roles[id] = "v"; rosterO[id] = { name: pl[id].name || "?", color: pl[id].color || "#c8463a" }; });
    shuffled.slice(0, Math.max(1, Math.min(nW, ids.length - 1))).forEach((id) => (roles[id] = "w"));
    ctx.updateData("", {
      state: { phase: "dawn", phaseEnd: now() + DUR.normal.dawn * 1000, day: 1, roles, roster: rosterO, short: !!short, test: !!short, matchId: "lg_" + Date.now(), winner: null, hanged: null },
      votes: null, dead: null, hits: null, doors: null
    });
  }

  // ---------------- ÉCRANS ----------------
  function chips(ids, withDead) {
    return ids.map((id) => `<span class="lg-chip ${withDead && isDead(id) ? "dead" : ""}"><i style="background:${esc(colorOf(id))}"></i>${esc(nameOf(id))}</span>`).join("");
  }
  function micBlock() {
    return `<div class="lg-row"><button class="lg-btn ${micTrack ? "on" : ""}" id="lg-mic">${micTrack ? "Micro activé" : "Activer le micro"}</button>
      <div class="lg-meter" title="Niveau du micro"><b id="lg-lvl"></b><u id="lg-thm" style="left:${Math.min(100, threshold * 1000)}%"></u></div></div>
      <div class="lg-row" style="font-size:.85rem;color:#aab4c4">Seuil : la barre doit dépasser le trait jaune quand tu chuchotes, pas quand tu respires.
      <input type="range" id="lg-th" min="0.002" max="0.1" step="0.001" value="${threshold}" style="width:180px"></div>`;
  }
  function bindMic(root = card) {
    const b = root.querySelector("#lg-mic");
    if (b) b.onclick = async () => { await enableMic(); renderOverlay(true); if (menuOpen) renderMenu(); };
    const th = root.querySelector("#lg-th");
    if (th) th.oninput = (e) => { threshold = +e.target.value; try { localStorage.setItem("lg_mic_th", threshold); } catch {} container.querySelectorAll("#lg-thm").forEach((m) => (m.style.left = Math.min(100, threshold * 1000) + "%")); };
  }
  let ovKey = "";
  function renderOverlay(force) {
    const phase = st && st.phase;
    const pl = players(), ids = Object.keys(pl);
    let key, html = "";
    if (!phase || phase === "lobby") {
      key = "lobby" + ids.join() + ctx.isHost() + !!micTrack;
      const nW = defaultWolves(ids.length);
      html = `<h2>🐺 Loup-Garou — monde ouvert</h2>
        <p>Carte : Village, forêt et montagne (510 m). Un ou plusieurs loups sont tirés au sort. Le jour, on enquête et on vote ; la nuit, les loups se transforment et chassent. Le vocal est de proximité, micro toujours ouvert.</p>
        <div class="lg-players">${chips(ids)}</div>
        <p style="margin-bottom:4px">Active le micro pour parler <b>et</b> pour entendre les autres. Un casque est conseillé.</p>
        ${micBlock()}
        ${ctx.isHost() ? `<div class="lg-row">Loups :
            <select id="lg-nw" class="lg-btn">${[1, 2, 3].map((n) => `<option ${n === nW ? "selected" : ""}>${n}</option>`).join("")}</select>
            <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="lg-short"> Mode test (créatif, durées courtes)</label></div>
          <div class="lg-row"><button class="lg-btn main" id="lg-start">Lancer la partie</button>
          ${ids.length < 3 ? '<span style="color:#f0b545;font-size:.85rem">Prévu pour 5 à 10 joueurs, mais tu peux tester à 2.</span>' : ""}</div>`
          : `<p>En attente de l'hôte…</p>`}`;
    } else if (phase === "end") {
      key = "end" + st.winner + ctx.isHost();
      const ids2 = Object.keys(roster());
      html = `<h2>${st.winner === "w" ? "🐺 Les loups ont gagné" : "🏡 Le village a gagné"}</h2>
        <p>Loups : ${ids2.filter((id) => st.roles[id] === "w").map((id) => esc(nameOf(id))).join(", ")}</p>
        <div class="lg-players">${chips(ids2, true)}</div>
        ${ctx.isHost() ? '<div class="lg-row"><button class="lg-btn main" id="lg-again">Retour au salon</button></div>' : "<p>En attente de l'hôte…</p>"}`;
    } else if (phase === "vote" && voteOpen && !isDead(me)) {
      const alive = Object.keys(roster()).filter((id) => !isDead(id));
      const tally = {}; for (const [v, t] of Object.entries(votesData || {})) if (!isDead(v)) tally[t] = (tally[t] || 0) + 1;
      key = "vote" + JSON.stringify(votesData) + alive.join();
      html = `<h2>Vote du village</h2><p>Désigne qui pendre. Égalité = personne n'est pendu.</p>
        <div class="lg-vote">${alive.filter((id) => id !== me).map((id) => `<button class="lg-btn ${votesData && votesData[me] === id ? "on" : ""}" data-v="${esc(id)}"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${esc(colorOf(id))}"></i> ${esc(nameOf(id))}<small>${tally[id] ? tally[id] + " voix" : ""}</small></button>`).join("")}</div>
        <div class="lg-row"><button class="lg-btn" id="lg-vclose">Fermer (B pour rouvrir)</button></div>`;
    } else {
      key = "none";
    }
    if (key === ovKey && !force) return;
    ovKey = key;
    if (key === "none") { ov.classList.remove("on"); return; }
    card.innerHTML = html; ov.classList.add("on");
    if (document.pointerLockElement) document.exitPointerLock?.();
    bindMic();
    const sb = card.querySelector("#lg-start");
    if (sb) sb.onclick = async () => { await ensureAudio(); startGame(+card.querySelector("#lg-nw").value, card.querySelector("#lg-short").checked); };
    const ag = card.querySelector("#lg-again");
    if (ag) ag.onclick = () => ctx.updateData("", { state: { phase: "lobby" }, votes: null, dead: null, hits: null });
    card.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => ctx.setData(`votes/${me}`, b.dataset.v)));
    const vc = card.querySelector("#lg-vclose");
    if (vc) vc.onclick = () => { voteOpen = false; voteDismissed = true; renderOverlay(true); };
  }
  function renderHud(dt) {
    const phase = st && st.phase;
    const lv = updateGate(dt);
    container.querySelectorAll("#lg-lvl").forEach((el) => (el.style.width = Math.min(100, lv * 1000) + "%"));
    $("lg-micT").firstChild.textContent = micTrack ? (cry ? "cri" : "ouvert") : "coupé";
    $("lg-micdot").style.background = micTrack ? (gateOpen ? "#46c46a" : "#555") : "#a33";
    if (!inGame()) { $("lg-top").textContent = "Loup-Garou — salon"; $("lg-role").textContent = "En attente"; }
    else {
      const rem = Math.max(0, Math.ceil((st.phaseEnd - now()) / 1000));
      const mm = Math.floor(rem / 60), sss = String(rem % 60).padStart(2, "0");
      $("lg-top").textContent = phase === "end" ? "Fin de partie" : `Jour ${st.day} · ${PHASE_LABEL[phase] || phase} · ${rem > 99999 ? "∞" : mm + ":" + sss}`;
      const r = myRole();
      $("lg-role").innerHTML = isDead(me) ? "👻 Fantôme" : r === "w" ? '<span style="color:#ff6b5a">🐺 Loup-garou</span>' : "🏡 Villageois";
    }
    $("lg-hpT").textContent = P.hp; $("lg-hp").style.width = P.hp + "%";
    const wolf = amWolfForm(), stMax = wolf ? SPEED.wSprintDur : SPEED.sprintDur;
    $("lg-stT").textContent = wolf && P.wind > SPEED.wRec - SPEED.wWindDur ? "essoufflé" : `${(P.st * stMax).toFixed(1).replace(".", ",")} s`;
    $("lg-st").style.width = P.st * 100 + "%";
    const ids = inGame() ? Object.keys(roster()) : Object.keys(players());
    $("lg-right").innerHTML = ids.map((id) => `<div class="${inGame() && isDead(id) ? "dead" : ""}"><i style="background:${esc(colorOf(id))}"></i>${esc(nameOf(id))}${id === me ? " (toi)" : ""}</div>`).join("");
    const ch = $("lg-charge"); ch.style.display = charging > 0 ? "block" : "none"; ch.firstChild.style.width = Math.min(100, (charging / ATTACK.chargeTime) * 100) + "%";
    $("lg-keys").textContent = isDead(me) && inGame() ? "Fantôme : ZQSD voler · Espace monter · C descendre · Maj plus vite" :
      amWolfForm() ? "Loup : clic gauche balayage · clic droit maintenu 1 s coup chargé · Maj sprint court" :
      "ZQSD · Maj sprint · Espace saut · C accroupi · E porte · V crier · B voter · M menu";
  }

  // ---------------- PORTES ----------------
  function toggleDoor() {
    if (amGhost()) return;
    let best = null, bd = 2.8;
    doors.forEach((d, i) => { const dd = Math.hypot(d.cx - P.x, d.cz - P.z); if (dd < bd) { bd = dd; best = i; } });
    if (best === null) return;
    ctx.setData(`doors/${best}`, doors[best].open ? null : 1);
  }

  // ---------------- MENU ET MODE TEST ----------------
  const menu = $("lg-menu"), mcard = $("lg-mcard");
  const TP_SPOTS = [["Place", 0, 6], ["Champs de blé", 180, 150], ["Grange", 176, 125], ["Moulin", W.MILL.x + 8, W.MILL.z], ["Rocher du guet", -170, -176], ["Clocher", 0, -112], ["Forêt", -150, 20], ["Sommet", W.PEAK.x, W.PEAK.z]];
  function openMenu() { menuOpen = true; if (document.pointerLockElement) document.exitPointerLock?.(); renderMenu(); menu.classList.add("on"); }
  function closeMenu() { menuOpen = false; menu.classList.remove("on"); }
  function renderMenu() {
    const test = st && st.test && inGame();
    const host = ctx.isHost();
    let h = `<h2>Menu</h2>
      <div class="lg-row"><button class="lg-btn main" data-m="resume">Reprendre</button><button class="lg-btn" data-m="fs">Plein écran</button></div>
      <div class="lg-sec"><h3>Son et commandes</h3>
        <div class="lg-slider">Volume des voix <input type="range" min="0" max="3" step="0.05" value="${settings.vol}" data-s="vol"><span>${Math.round(settings.vol * 100)} %</span></div>
        <div class="lg-slider">Sensibilité souris <input type="range" min="0.3" max="3" step="0.05" value="${settings.sens}" data-s="sens"><span>${settings.sens.toFixed(2)}</span></div>
        ${micBlock()}
      </div>
      <div class="lg-sec"><h3>Partie</h3><div class="lg-grid">
        ${host && inGame() ? '<button class="lg-btn" data-m="endgame">Terminer la partie (retour au salon)</button>' : ""}
        ${host ? '<button class="lg-btn" data-m="site">Retour aux jeux du site</button>' : ""}
        ${!host && inGame() && !isDead(me) ? '<button class="lg-btn" data-m="abandon">Abandonner (devenir fantôme)</button>' : ""}
      </div>${!host ? '<p style="margin-top:8px">Pour quitter complètement, utilise la barre du salon en haut du site.</p>' : ""}</div>`;
    if (test) {
      const ph = ["dawn", "vote", "hang", "day", "dusk", "transform", "night"];
      h += `<div class="lg-sec"><h3>Mode test (créatif)</h3>
        <div class="lg-slider" style="color:#aab4c4">Phase actuelle : ${PHASE_LABEL[st.phase] || st.phase}, jour ${st.day}</div>
        <div class="lg-grid">${ph.map((k) => `<button class="lg-btn ${st.phase === k ? "on" : ""}" data-ph="${k}">${PHASE_LABEL[k]}</button>`).join("")}</div>
        <div class="lg-grid" style="margin-top:6px">
          <button class="lg-btn" data-m="end0">Finir la phase</button><button class="lg-btn" data-m="plus60">+60 s</button><button class="lg-btn" data-m="pause">Chrono infini</button><button class="lg-btn" data-m="day1">Jour +1</button>
        </div>
        <div class="lg-grid" style="margin-top:6px">
          <button class="lg-btn ${myRole() === "w" ? "on" : ""}" data-m="rolew">Être loup</button><button class="lg-btn ${myRole() !== "w" ? "on" : ""}" data-m="rolev">Être villageois</button>
          <button class="lg-btn" data-m="heal">Soigner</button><button class="lg-btn" data-m="die">Mourir</button><button class="lg-btn" data-m="revive">Ressusciter</button><button class="lg-btn" data-m="reviveall">Ressusciter tout le monde</button>
          <button class="lg-btn" data-m="win">Vérifier la victoire</button>
        </div>
        <div class="lg-grid" style="margin-top:6px">
          <button class="lg-btn ${testFly ? "on" : ""}" data-m="fly">Vol libre</button><button class="lg-btn ${testStam ? "on" : ""}" data-m="stam">Endurance infinie</button>
          <button class="lg-btn" data-m="doors">Ouvrir toutes les portes</button><button class="lg-btn" data-m="doorsc">Fermer toutes les portes</button>
        </div>
        <div class="lg-grid" style="margin-top:6px">${TP_SPOTS.map((t, i) => `<button class="lg-btn" data-tp="${i}">${t[0]}</button>`).join("")}</div>
      </div>`;
    }
    mcard.innerHTML = h;
    bindMic(mcard);
    mcard.querySelectorAll("[data-s]").forEach((el) => (el.oninput = (e) => {
      const k = el.dataset.s; settings[k] = +e.target.value; saveSettings();
      el.nextElementSibling.textContent = k === "vol" ? Math.round(settings.vol * 100) + " %" : settings.sens.toFixed(2);
      if (k === "vol" && master) master.gain.value = settings.vol;
    }));
    const D = () => durs();
    const act = {
      resume: () => closeMenu(),
      fs: () => { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); else shell.requestFullscreen?.().catch(() => {}); },
      endgame: () => { ctx.updateData("", { state: { phase: "lobby" }, votes: null, dead: null, hits: null, doors: null }); closeMenu(); },
      site: () => ctx.backToLobby?.(),
      abandon: () => { ctx.setData(`dead/${me}`, { by: "abandon", x: P.x, y: P.y, z: P.z, day: st.day }); closeMenu(); },
      end0: () => ctx.updateData("state", { phaseEnd: now() }),
      plus60: () => ctx.updateData("state", { phaseEnd: Math.max(now(), st.phaseEnd) + 60000 }),
      pause: () => ctx.updateData("state", { phaseEnd: now() + 1e9 }),
      day1: () => ctx.updateData("state", { day: (st.day || 1) + 1 }),
      rolew: () => ctx.updateData("state/roles", { [me]: "w" }),
      rolev: () => ctx.updateData("state/roles", { [me]: "v" }),
      heal: () => { P.hp = 100; },
      die: () => ctx.setData(`dead/${me}`, { by: "test", x: P.x, y: P.y, z: P.z, day: st.day }),
      revive: () => { ctx.removeData(`dead/${me}`); P.hp = 100; teleport(P.x, P.z); },
      reviveall: () => { ctx.removeData("dead"); P.hp = 100; },
      win: () => { checkWin.force = true; checkWin(); checkWin.force = false; },
      fly: () => { testFly = !testFly; if (!testFly) teleport(P.x, P.z); },
      stam: () => { testStam = !testStam; },
      doors: () => { const o = {}; doors.forEach((d, i) => (o[i] = 1)); ctx.setData("doors", o); },
      doorsc: () => ctx.removeData("doors")
    };
    mcard.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { act[b.dataset.m]?.(); if (menuOpen) setTimeout(renderMenu, 150); }));
    mcard.querySelectorAll("[data-ph]").forEach((b) => (b.onclick = () => { const k = b.dataset.ph; ctx.updateData("state", { phase: k, phaseEnd: now() + D()[k] * 1000 }); setTimeout(renderMenu, 200); }));
    mcard.querySelectorAll("[data-tp]").forEach((b) => (b.onclick = () => { const t = TP_SPOTS[+b.dataset.tp]; teleport(t[1], t[2]); closeMenu(); }));
  }

  // ---------------- ÉVÉNEMENTS DE PHASE ----------------
  function onPhaseChange(prev, cur) {
    if (!inGame()) return;
    if (cur === "dawn") {
      if (!isDead(me)) { const [x, z, a] = spawnSpot(); teleport(x, z); P.yaw = a + Math.PI; P.hp = 100; P.st = 1; P.wind = 0; }
      if (prev === null || prev === "lobby" || prev === "end") {
        toast(myRole() === "w" ? "Tu es <span style='color:#ff6b5a'>LOUP-GAROU</span>. Isole-toi avant la nuit." : "Tu es <b>VILLAGEOIS</b>. Survis et démasque les loups.", 6000);
        P.hp = 100;
      } else toast("Le jour se lève. Tout le monde revient sur la place.");
      voteDismissed = false;
    }
    if (cur === "vote") {
      voteOpen = true; voteDismissed = false;
      if (!isDead(me)) { const [x, z, a] = spawnSpot(6); teleport(x, z); P.yaw = a; P.pitch = -0.05; }
    }
    if (cur === "hang" && st.hanged) toast(st.hanged.id ? `${esc(nameOf(st.hanged.id))} est pendu : c'était ${st.hanged.camp === "w" ? "un loup-garou" : "un villageois"}.` : "Égalité : personne n'est pendu.", 6000);
    if (cur === "day") voteOpen = false;
    if (cur === "dusk") toast("Le soleil se couche…");
    if (cur === "transform" && myRole() === "w" && !isDead(me)) { P.frozenUntil = performance.now() / 1000 + durs().transform; P.st = 1; P.wind = 0; toast("Tu te transformes !", 3000); }
    if (cur === "night") toast(myRole() === "w" ? "Chasse. Clic gauche : balayage · clic droit maintenu : coup chargé." : "La nuit tombe. Cache-toi.", 4000);
  }

  // ---------------- ENTRÉES ----------------
  on(window, "keydown", (e) => {
    if (!shell.isConnected) return;
    if (e.target && ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
    keys[e.code] = true;
    if (e.code === "KeyV") cry = true;
    if (e.code === "KeyE") toggleDoor();
    if (e.code === "KeyM") { menuOpen ? closeMenu() : openMenu(); }
    if (e.code === "KeyB" && st && st.phase === "vote" && !isDead(me)) { voteOpen = !voteOpen; renderOverlay(true); }
    if (locked && ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) e.preventDefault();
  });
  on(window, "keyup", (e) => { keys[e.code] = false; if (e.code === "KeyV") cry = false; });
  on(window, "blur", () => { for (const k in keys) keys[k] = false; cry = false; charging = 0; });
  on(gl, "click", async () => {
    await ensureAudio();
    if (!locked) { try { const p = gl.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch {} }
  });
  on(document, "pointerlockchange", () => {
    locked = document.pointerLockElement === gl;
    if (!locked && !menuOpen && !ov.classList.contains("on") && shell.isConnected) openMenu();
  });
  let dragLook = null;
  on(gl, "pointerdown", (e) => {
    if (!locked) { dragLook = [e.clientX, e.clientY]; return; }
    if (e.button === 0) quickAttack();
    if (e.button === 2 && canAttack()) charging = 0.0001;
  });
  on(gl, "contextmenu", (e) => e.preventDefault());
  on(window, "pointerup", (e) => {
    dragLook = null;
    if (e.button === 2 && charging > 0) { if (charging >= ATTACK.chargeTime) chargedAttack(); else toast("Charge trop courte", 700); charging = 0; }
  });
  on(window, "pointermove", (e) => {
    let dx = 0, dy = 0;
    if (locked) { dx = e.movementX; dy = e.movementY; }
    else if (dragLook) { dx = e.clientX - dragLook[0]; dy = e.clientY - dragLook[1]; dragLook = [e.clientX, e.clientY]; }
    else return;
    P.yaw -= dx * 0.0024 * settings.sens; P.pitch = clamp(P.pitch - dy * 0.0024 * settings.sens, -1.5, 1.5);
  });

  // ---------------- RÉSEAU ----------------
  ctx.onDisconnectRemove?.(`pos/${me}`);
  ctx.removeData(`rtc/${me}`);
  ctx.listenData("state", (v) => {
    const prev = st && st.phase;
    st = v || { phase: "lobby" };
    if (st.phase !== lastPhase) { const p0 = lastPhase; lastPhase = st.phase; onPhaseChange(p0, st.phase); }
    renderOverlay();
  });
  ctx.listenData("pos", onPos);
  ctx.listenData("dead", (v) => {
    const before = deadData || {};
    deadData = v || {};
    for (const id of Object.keys(deadData)) if (!before[id] && st && st.phase !== "hang" && deadData[id].by !== "vote" && id !== me) { /* mort silencieuse la nuit */ }
    if (ctx.isHost()) checkWin();
  });
  ctx.listenData("doors", (v) => {
    doors.forEach((d, i) => { d.open = !!(v && v[i]); d.solid.off = d.open; d.target = d.open ? d.openAng : 0; });
  });
  ctx.listenData("votes", (v) => { votesData = v || {}; renderOverlay(); });
  const seenHits = new Set(), seenRtc = new Set();
  ctx.listenData(`hits/${me}`, (v) => {
    if (!v) return;
    for (const [k, h] of Object.entries(v)) {
      if (seenHits.has(k)) continue; seenHits.add(k);
      ctx.removeData(`hits/${me}/${k}`);
      if (!inGame() || isDead(me) || !st || !["night", "transform"].includes(st.phase)) continue;
      if (h.kx || h.kz) { P.kb = 0.25; P.kbv.set(h.kx, h.kz); }
      hurt(h.dmg, "loup");
    }
  });
  ctx.listenData(`rtc/${me}`, (v) => {
    if (!v) return;
    for (const [k, msg] of Object.entries(v)) { if (seenRtc.has(k)) continue; seenRtc.add(k); ctx.removeData(`rtc/${me}/${k}`); onRtc(msg); }
  });
  ctx.onPlayersChange?.(() => { syncPeers(); renderOverlay(); });
  for (const id of Object.keys(players())) if (id !== me) rtcSend(id, { t: "hello" });
  setTimeout(syncPeers, 800);

  function sendPos() {
    const t = performance.now();
    if (t - lastSend < 100) return;
    lastSend = t;
    ctx.updateData(`pos/${me}`, { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(3), c: P.crouch ? 1 : 0, cry: cry ? 1 : 0, t: Date.now() });
  }

  // ---------------- BOUCLE ----------------
  const resize = () => { const r = shell.getBoundingClientRect(); if (!r.width) return; R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(shell);
  teleport(0, 6);
  let last = performance.now(), raf = 0, hostT = 0, alive = true;
  const overview = new THREE.Vector3(0, 140, 190);
  function loop(tm) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (tm - last) / 1000); last = tm;
    if (charging > 0) charging += dt;
    step(dt);
    if (inGame() || !st || st.phase === "lobby") sendPos();
    if ((hostT += dt) > 0.25) { hostT = 0; nextPhase(); }
    for (const d of doors) { d.ang += (d.target - d.ang) * Math.min(1, dt * 8); d.pivot.rotation.y = d.ang; }
    applyLook();
    renderOthers(dt);
    updateVoices();
    renderHud(dt);
    const cinematic = st && ["dawn", "dusk"].includes(st.phase) && inGame();
    if (cinematic) { cam.position.lerp(overview, Math.min(1, dt * 2)); cam.lookAt(0, 0, -20); }
    else {
      cam.position.copy(eyePos());
      cam.rotation.set(P.pitch, P.yaw, 0, "YXZ");
    }
    sun.position.set(P.x + 60, 120, P.z + 40); sun.target.position.set(P.x, 0, P.z);
    R.render(scene, cam);
  }
  raf = requestAnimationFrame(loop);
  renderOverlay(true);
  if (ctx.debug) window.__lg = { P, peers, others, doors, openMenu, toggleDoor, get settings() { return settings; }, quickAttack, chargedAttack, teleport, get st() { return st; }, get dead() { return deadData; }, get actx() { return actx; } };
  on(card, "click", () => { ensureAudio(); });

  activeCleanup = () => {
    alive = false; cancelAnimationFrame(raf); ro.disconnect();
    disposers.forEach((f) => f());
    for (const id of [...peers.keys()]) closePeer(id);
    try { micStream && micStream.getTracks().forEach((t) => t.stop()); } catch {}
    try { actx && actx.close(); } catch {}
    try { ctx.removeData(`pos/${me}`); } catch {}
    if (document.pointerLockElement) document.exitPointerLock?.();
    if (document.fullscreenElement === shell) document.exitFullscreen?.().catch(() => {});
    try { R.dispose(); } catch {}
  };
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
