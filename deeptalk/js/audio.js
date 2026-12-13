/**
 * DeepTalk · Le Refuge — Studio Audio Procédural V5.1 (Sanctuarisé)
 * 10 pistes naturelles Web Audio API (ruisseau à bulles, feu lent organique, 3 espèces d'oiseaux,
 * orage lointain + éclair, vent, cascade, forêt, pluie 3D, grillons/chouette, carillon),
 * 6 presets en fondu doux, et moteur musical contemplatif style Minecraft (C418).
 */

import { smoothstep } from './terrain.js';

const TRACK_DEFS = [
  { id: 'wind', name: 'Vent de montagne', icon: '🌬️', def: 52 },
  { id: 'fire', name: 'Feu & Cheminée', icon: '🔥', def: 46 },
  { id: 'stream', name: "Ruisseau d'alpage", icon: '💧', def: 28 },
  { id: 'waterfall', name: 'Cascade lointaine', icon: '🌊', def: 0 },
  { id: 'forest', name: 'Forêt & Sapins', icon: '🌲', def: 32 },
  { id: 'rain', name: 'Pluie fine (3D)', icon: '🌧️', def: 0 },
  { id: 'birds', name: "Oiseaux d'alpage", icon: '🐦', def: 45 },
  { id: 'crickets', name: 'Grillons & Chouette', icon: '🦗', def: 40 },
  { id: 'thunder', name: 'Orage lointain', icon: '⛈️', def: 0 },
  { id: 'chimes', name: 'Carillon en bois', icon: '🎐', def: 15 }
];

const AUDIO_PRESETS = {
  printemps: { wind: 50, fire: 35, stream: 32, waterfall: 0, forest: 35, rain: 0, birds: 55, crickets: 35, thunder: 0, chimes: 18, music: 45 },
  feu: { wind: 25, fire: 78, stream: 0, waterfall: 0, forest: 15, rain: 0, birds: 0, crickets: 45, thunder: 0, chimes: 0, music: 52 },
  pluie: { wind: 35, fire: 62, stream: 18, waterfall: 0, forest: 25, rain: 68, birds: 0, crickets: 0, thunder: 42, chimes: 0, music: 48 },
  torrent: { wind: 40, fire: 0, stream: 72, waterfall: 58, forest: 40, rain: 0, birds: 42, crickets: 15, thunder: 0, chimes: 12, music: 35 },
  samedi: { wind: 30, fire: 55, stream: 22, waterfall: 0, forest: 22, rain: 0, birds: 0, crickets: 52, thunder: 0, chimes: 20, music: 68 },
  silence: { wind: 18, fire: 0, stream: 0, waterfall: 0, forest: 14, rain: 0, birds: 18, crickets: 18, thunder: 0, chimes: 0, music: 0 }
};

// 4 Compositions Originales Contemplatives (Piano Feutré & Nappes Douces)
const MUSIC_TRACKS = [
  {
    title: "Samedi Soir (L'Infini)",
    bpm: 60,
    events: [
      { b: 0, n: [53, 60, 65, 69], d: 4.5, v: 0.48, pad: [41, 53, 60] },
      { b: 3, n: [72], d: 3.0, v: 0.42 },
      { b: 6, n: [50, 57, 64, 65], d: 4.5, v: 0.46 },
      { b: 9, n: [69], d: 2.8, v: 0.38 },
      { b: 11, n: [67], d: 3.0, v: 0.35 },
      { b: 14, n: [46, 53, 58, 62, 69], d: 5.0, v: 0.48, pad: [46, 53, 62] },
      { b: 18, n: [72], d: 3.2, v: 0.44 },
      { b: 20, n: [74], d: 3.5, v: 0.40 },
      { b: 23, n: [48, 55, 60, 62, 64], d: 5.5, v: 0.45 },
      { b: 27, n: [67], d: 4.0, v: 0.38 }
    ],
    lengthBeats: 33
  },
  {
    title: "Rosée d'Alpage",
    bpm: 68,
    events: [
      { b: 0, n: [57], d: 2.8, v: 0.42, pad: [45, 57, 64] },
      { b: 1.5, n: [64], d: 2.5, v: 0.40 },
      { b: 3, n: [69], d: 3.2, v: 0.46 },
      { b: 4.5, n: [73], d: 3.4, v: 0.44 },
      { b: 8, n: [54, 61, 64], d: 4.0, v: 0.44 },
      { b: 10.5, n: [69], d: 2.8, v: 0.42 },
      { b: 12, n: [71], d: 3.2, v: 0.40 },
      { b: 15, n: [50, 57, 62, 66], d: 4.8, v: 0.48, pad: [50, 57, 66] },
      { b: 18.5, n: [73], d: 3.0, v: 0.42 },
      { b: 21, n: [52, 59, 64, 68], d: 5.0, v: 0.44 },
      { b: 24, n: [69], d: 4.2, v: 0.40 }
    ],
    lengthBeats: 30
  },
  {
    title: 'Sous les Étoiles',
    bpm: 58,
    events: [
      { b: 0, n: [51, 58, 63, 67], d: 5.2, v: 0.45, pad: [39, 51, 58] },
      { b: 4, n: [70], d: 3.5, v: 0.38 },
      { b: 7, n: [74], d: 3.8, v: 0.40 },
      { b: 11, n: [48, 55, 62, 63], d: 5.0, v: 0.46, pad: [48, 55, 63] },
      { b: 15, n: [67], d: 3.2, v: 0.38 },
      { b: 19, n: [44, 51, 56, 60, 67], d: 5.5, v: 0.48, pad: [44, 51, 60] },
      { b: 23, n: [70], d: 4.0, v: 0.42 },
      { b: 26, n: [63], d: 4.5, v: 0.36 }
    ],
    lengthBeats: 32
  },
  {
    title: 'Sommet Oublié',
    bpm: 64,
    events: [
      { b: 0, n: [55, 62, 67], d: 4.2, v: 0.46, pad: [43, 55, 62] },
      { b: 2.5, n: [71], d: 3.2, v: 0.42 },
      { b: 5, n: [74], d: 3.5, v: 0.44 },
      { b: 8, n: [52, 59, 66, 67], d: 4.8, v: 0.46 },
      { b: 12, n: [71], d: 3.2, v: 0.40 },
      { b: 15, n: [48, 55, 60, 64, 71], d: 5.2, v: 0.48, pad: [48, 55, 64] },
      { b: 19.5, n: [69], d: 3.0, v: 0.40 },
      { b: 22, n: [50, 57, 62, 67], d: 4.8, v: 0.44 },
      { b: 26, n: [66], d: 4.5, v: 0.38 }
    ],
    lengthBeats: 32
  }
];

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

/**
 * Initialise le Studio Audio, génère la table de mixage UI et branche tous les contrôles.
 */
export function createAudioStudio({ getNightFactor, getWindStrength, onLightning, showToast }) {
  const mixState = {
    initialized: false,
    muted: false,
    masterVol: 0.80,
    musicVol: 0.55,
    syncDayNight: true,
    tracks: Object.fromEntries(TRACK_DEFS.map((t) => [t.id, { vol: t.def / 100, enabled: t.def > 0 }]))
  };

  let audioCtx = null;
  let masterGain = null;
  let musicBus = null;
  let reverbNode = null;
  let manualBirdsOverride = false;
  let audioSyncTimer = 0;
  const trackNodes = {};

  function createNoiseBuffer(ctx, type = 'pink', dur = 4.0) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const out = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        out[i] = last * 3.2;
      } else {
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
        b6 = w * 0.115926;
      }
    }
    return buf;
  }

  function createReverbIR(ctx, dur = 3.2, decay = 2.6) {
    const len = Math.floor(ctx.sampleRate * dur);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return ir;
  }

  function pulseLed(id) {
    const led = document.getElementById(`led-${id}`);
    if (!led) return;
    led.classList.add('led-pulse');
    clearTimeout(led._pt);
    led._pt = setTimeout(() => led.classList.remove('led-pulse'), 220);
  }

  function getEffectiveTrackVol(id) {
    const tr = mixState.tracks[id];
    if (!tr || !tr.enabled) return 0;
    let v = tr.vol;
    const nightFactor = getNightFactor();
    if (mixState.syncDayNight) {
      if (id === 'birds' && !manualBirdsOverride) v *= 1 - smoothstep(0.25, 0.75, nightFactor);
      if (id === 'crickets') v *= smoothstep(0.20, 0.75, nightFactor);
    }
    if (id === 'wind') v *= 0.55 + getWindStrength() * 0.75;
    return v;
  }

  function applyAllTrackGains(ramp = 0.15) {
    if (!mixState.initialized) return;
    const now = audioCtx.currentTime;
    masterGain.gain.setTargetAtTime(mixState.muted ? 0 : mixState.masterVol, now, ramp * 0.4);
    musicBus.gain.setTargetAtTime(mixState.musicVol * 0.55, now, ramp * 0.4);
    TRACK_DEFS.forEach((t) => {
      const node = trackNodes[t.id];
      const boost = t.id === 'birds' || t.id === 'thunder' || t.id === 'fire' ? 0.85 : 0.60;
      if (node) node.gain.gain.setTargetAtTime(getEffectiveTrackVol(t.id) * boost, now, ramp);
    });
  }

  function updateAudioHudIcon() {
    const active = mixState.initialized && !mixState.muted && mixState.masterVol > 0.01;
    document.getElementById('hud-audio-icon').textContent = active ? '🔊' : '🔇';
    document.getElementById('btn-open-audio').classList.toggle('active', active);
    document.getElementById('master-mute-icon').textContent = mixState.muted ? '🔇' : '🔊';
    document.getElementById('master-mute-label').textContent = mixState.muted ? 'Audio Muet' : 'Audio Actif';
  }

  // --- SYNTHÈSE SPÉCIALISÉE V5.1 ---
  function triggerFireCrackle(atOffset = 0) {
    if (!mixState.initialized || audioCtx.state !== 'running' || mixState.muted) return;
    const now = audioCtx.currentTime + atOffset;
    const isDeepLog = Math.random() < 0.25;
    const dur = isDeepLog ? 0.025 : 0.006 + Math.random() * 0.012;
    const len = Math.max(64, Math.floor(audioCtx.sampleRate * dur));
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, isDeepLog ? 2.2 : 3.4);
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isDeepLog ? 450 + Math.random() * 450 : 1500 + Math.random() * 2700;
    bp.Q.value = isDeepLog ? 1.8 : 2.6;
    const g = audioCtx.createGain();
    const peak = isDeepLog ? 0.42 : 0.32 + Math.random() * 0.30;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    const pan = audioCtx.createStereoPanner();
    pan.pan.value = (Math.random() - 0.5) * 0.55;
    src.connect(bp);
    bp.connect(g);
    g.connect(pan);
    pan.connect(trackNodes.fire.gain);
    src.start(now);
    if (atOffset === 0) pulseLed('fire');
  }

  function triggerStreamBubble() {
    if (!mixState.initialized || audioCtx.state !== 'running' || mixState.muted) return;
    const now = audioCtx.currentTime;
    const dur = 0.025 + Math.random() * 0.030;
    const highMode = Math.random() < 0.5;
    const f0 = highMode ? 700 + Math.random() * 350 : 450 + Math.random() * 220;
    const f1 = highMode ? 1050 + Math.random() * 400 : 680 + Math.random() * 270;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const pan = audioCtx.createStereoPanner();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
    pan.pan.value = (Math.random() - 0.5) * 1.3;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.042 + Math.random() * 0.025, now + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(pan);
    pan.connect(trackNodes.stream.gain);
    osc.start(now);
    osc.stop(now + dur + 0.01);
    if (Math.random() < 0.22) pulseLed('stream');
  }

  function triggerBirdSong() {
    if (!mixState.initialized || audioCtx.state !== 'running' || mixState.muted) return;
    const now = audioCtx.currentTime;
    const pan = audioCtx.createStereoPanner();
    pan.pan.value = (Math.random() - 0.5) * 1.5;
    pan.connect(trackNodes.birds.gain);
    const species = Math.floor(Math.random() * 3);
    pulseLed('birds');

    if (species === 0) {
      // Mésange : "ti-tu, ti-tu"
      for (let r = 0; r < 2; r++) {
        const t0 = now + r * 0.32;
        [[3700, 0, 0.09], [3000, 0.11, 0.13]].forEach(([freq, off, d]) => {
          const o1 = audioCtx.createOscillator();
          const o2 = audioCtx.createOscillator();
          const g2 = audioCtx.createGain();
          const env = audioCtx.createGain();
          o1.type = 'sine';
          o1.frequency.setValueAtTime(freq, t0 + off);
          o2.type = 'sine';
          o2.frequency.setValueAtTime(freq * 2, t0 + off);
          g2.gain.value = 0.12;
          env.gain.setValueAtTime(0.0001, t0 + off);
          env.gain.linearRampToValueAtTime(0.14, t0 + off + 0.015);
          env.gain.exponentialRampToValueAtTime(0.0001, t0 + off + d);
          o1.connect(env);
          o2.connect(g2);
          g2.connect(env);
          env.connect(pan);
          o1.start(t0 + off);
          o2.start(t0 + off);
          o1.stop(t0 + off + d + 0.02);
          o2.stop(t0 + off + d + 0.02);
        });
      }
    } else if (species === 1) {
      // Merle de montagne : phrase flûtée liée + vibrato
      const count = 3 + Math.floor(Math.random() * 3);
      const notes = [];
      for (let i = 0; i < count; i++) notes.push(1850 + Math.random() * 1200);
      const osc = audioCtx.createOscillator();
      const vib = audioCtx.createOscillator();
      const vibG = audioCtx.createGain();
      const env = audioCtx.createGain();
      osc.type = 'sine';
      vib.frequency.value = 18;
      vibG.gain.value = 26;
      vib.connect(vibG);
      vibG.connect(osc.frequency);
      let t = now;
      osc.frequency.setValueAtTime(notes[0], t);
      env.gain.setValueAtTime(0.0001, t);
      notes.forEach((f, idx) => {
        const step = 0.16 + Math.random() * 0.12;
        if (idx > 0) osc.frequency.exponentialRampToValueAtTime(f, t + 0.055);
        env.gain.linearRampToValueAtTime(0.15, t + 0.04);
        env.gain.linearRampToValueAtTime(0.10, t + step * 0.85);
        t += step;
      });
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(env);
      env.connect(pan);
      osc.start(now);
      vib.start(now);
      osc.stop(t + 0.16);
      vib.stop(t + 0.16);
    } else {
      // Pinson / Fauvette : cascade cristalline descendante
      const count = 5 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const t0 = now + i * 0.085;
        const fStart = 4100 - i * 210 + (Math.random() - 0.5) * 120;
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fStart, t0);
        osc.frequency.exponentialRampToValueAtTime(fStart * 0.9, t0 + 0.07);
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(0.13, t0 + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
        osc.connect(env);
        env.connect(pan);
        osc.start(t0);
        osc.stop(t0 + 0.09);
      }
    }
  }

  function triggerDistantThunder() {
    if (!mixState.initialized || audioCtx.state !== 'running' || mixState.muted) return;
    if (onLightning) onLightning();
    const delayMs = 700 + Math.random() * 500;

    setTimeout(() => {
      if (
        !mixState.initialized ||
        audioCtx.state !== 'running' ||
        mixState.muted ||
        getEffectiveTrackVol('thunder') < 0.02
      ) {
        return;
      }
      const now = audioCtx.currentTime;
      const dur = 4.8 + Math.random() * 2.6;
      const buf = createNoiseBuffer(audioCtx, 'brown', dur);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;

      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 1.2;
      lp.frequency.setValueAtTime(240, now);
      lp.frequency.exponentialRampToValueAtTime(60, now + dur);

      const env = audioCtx.createGain();
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.35, now + 0.35);
      env.gain.linearRampToValueAtTime(0.95, now + 0.95);
      env.gain.linearRampToValueAtTime(0.42, now + 1.85);
      env.gain.linearRampToValueAtTime(0.72, now + 2.55);
      env.gain.linearRampToValueAtTime(0.30, now + 3.45);
      env.gain.exponentialRampToValueAtTime(0.001, now + dur);

      const sub = audioCtx.createOscillator();
      const subG = audioCtx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(56, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + dur * 0.85);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(0.34, now + 0.9);
      subG.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);

      const pan = audioCtx.createStereoPanner();
      pan.pan.value = (Math.random() - 0.5) * 0.8;
      src.connect(lp);
      lp.connect(env);
      env.connect(pan);
      pan.connect(trackNodes.thunder.gain);
      sub.connect(subG);
      subG.connect(pan);
      src.start(now);
      sub.start(now);
      sub.stop(now + dur);
      pulseLed('thunder');
    }, delayMs);
  }

  let nextThunder = 9;
  let nextBird = 1.8;
  let nextCricket = 0.6;
  let nextOwl = 14;
  let nextChime = 4;

  function startNatureEventLoop() {
    const scheduleFire = () => {
      if (mixState.initialized && audioCtx.state === 'running' && !mixState.muted && getEffectiveTrackVol('fire') > 0.03) {
        triggerFireCrackle(0);
        if (Math.random() < 0.28) triggerFireCrackle(0.09 + Math.random() * 0.11);
      }
      setTimeout(scheduleFire, 400 + Math.random() * 1400);
    };
    setTimeout(scheduleFire, 500);

    const scheduleBubble = () => {
      if (mixState.initialized && audioCtx.state === 'running' && !mixState.muted && getEffectiveTrackVol('stream') > 0.04) {
        triggerStreamBubble();
      }
      setTimeout(scheduleBubble, 65 + Math.random() * 125);
    };
    setTimeout(scheduleBubble, 120);

    setInterval(() => {
      if (!mixState.initialized || audioCtx.state !== 'running' || mixState.muted) return;
      const now = audioCtx.currentTime;

      nextBird -= 0.25;
      if (nextBird <= 0) {
        nextBird = 1.8 + Math.random() * 2.7;
        if (getEffectiveTrackVol('birds') > 0.01) triggerBirdSong();
      }

      nextCricket -= 0.25;
      if (nextCricket <= 0) {
        nextCricket = 0.65 + Math.random() * 0.8;
        if (getEffectiveTrackVol('crickets') > 0.04) {
          const pan = audioCtx.createStereoPanner();
          pan.pan.value = (Math.random() - 0.5) * 1.4;
          pan.connect(trackNodes.crickets.gain);
          for (let i = 0; i < 3; i++) {
            const t0 = now + i * 0.055;
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 4150 + Math.random() * 250;
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(0.022, t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
            osc.connect(g);
            g.connect(pan);
            osc.start(t0);
            osc.stop(t0 + 0.05);
          }
          if (Math.random() < 0.35) pulseLed('crickets');
        }
      }

      nextOwl -= 0.25;
      if (nextOwl <= 0) {
        nextOwl = 16 + Math.random() * 20;
        if (getEffectiveTrackVol('crickets') > 0.15) {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(380, now);
          osc.frequency.exponentialRampToValueAtTime(330, now + 0.45);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.055, now + 0.1);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
          osc.connect(g);
          g.connect(trackNodes.crickets.gain);
          osc.start(now);
          osc.stop(now + 0.6);
          pulseLed('crickets');
        }
      }

      nextThunder -= 0.25;
      if (nextThunder <= 0) {
        const tv = getEffectiveTrackVol('thunder');
        nextThunder = 7 + (1 - tv) * 6 + Math.random() * 4.5;
        if (tv > 0.05) triggerDistantThunder();
      }

      nextChime -= 0.25;
      if (nextChime <= 0) {
        nextChime = Math.max(1.8, 5.5 - getWindStrength() * 3.0 + Math.random() * 4.0);
        if (getEffectiveTrackVol('chimes') > 0.04) {
          const penta = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
          const f0 = penta[Math.floor(Math.random() * penta.length)];
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          const pan = audioCtx.createStereoPanner();
          osc.type = 'sine';
          osc.frequency.value = f0;
          pan.pan.value = (Math.random() - 0.5) * 0.9;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.06, now + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
          osc.connect(g);
          g.connect(pan);
          pan.connect(trackNodes.chimes.gain);
          osc.start(now);
          osc.stop(now + 1.5);
          pulseLed('chimes');
        }
      }
    }, 250);
  }

  function init() {
    if (mixState.initialized) {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AC();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = mixState.muted ? 0 : mixState.masterVol;
    masterGain.connect(audioCtx.destination);

    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 3;
    comp.connect(masterGain);

    reverbNode = audioCtx.createConvolver();
    reverbNode.buffer = createReverbIR(audioCtx, 3.2, 2.6);
    const revWet = audioCtx.createGain();
    revWet.gain.value = 0.34;
    reverbNode.connect(revWet);
    revWet.connect(comp);

    musicBus = audioCtx.createGain();
    musicBus.gain.value = mixState.musicVol * 0.55;
    musicBus.connect(comp);
    const mRev = audioCtx.createGain();
    mRev.gain.value = 0.58;
    musicBus.connect(mRev);
    mRev.connect(reverbNode);
    const mDelay = audioCtx.createDelay(1.0);
    mDelay.delayTime.value = 0.42;
    const mFb = audioCtx.createGain();
    mFb.gain.value = 0.26;
    const mDelOut = audioCtx.createGain();
    mDelOut.gain.value = 0.22;
    musicBus.connect(mDelay);
    mDelay.connect(mFb);
    mFb.connect(mDelay);
    mDelay.connect(mDelOut);
    mDelOut.connect(reverbNode);

    const pinkBuf = createNoiseBuffer(audioCtx, 'pink', 5.0);
    const brownBuf = createNoiseBuffer(audioCtx, 'brown', 5.0);
    const makeLoopSource = (buf) => {
      const s = audioCtx.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.start();
      return s;
    };

    // 1. Vent
    {
      const g = audioCtx.createGain();
      g.gain.value = 0;
      g.connect(comp);
      g.connect(reverbNode);
      const f = audioCtx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 420;
      f.Q.value = 1.4;
      const lfo = audioCtx.createOscillator();
      const lfoG = audioCtx.createGain();
      lfo.frequency.value = 0.11;
      lfoG.gain.value = 210;
      lfo.connect(lfoG);
      lfoG.connect(f.frequency);
      lfo.start();
      makeLoopSource(pinkBuf).connect(f);
      f.connect(g);
      trackNodes.wind = { gain: g };
    }

    // 2. Feu & Cheminée
    {
      const g = audioCtx.createGain();
      g.gain.value = 0;
      g.connect(comp);
      const fLow = audioCtx.createBiquadFilter();
      fLow.type = 'lowpass';
      fLow.frequency.value = 150;
      const gLow = audioCtx.createGain();
      gLow.gain.value = 0.52;
      const lfo = audioCtx.createOscillator();
      const lfoG = audioCtx.createGain();
      lfo.frequency.value = 0.4;
      lfoG.gain.value = 0.14;
      lfo.connect(lfoG);
      lfoG.connect(gLow.gain);
      lfo.start();
      makeLoopSource(brownBuf).connect(fLow);
      fLow.connect(gLow);
      gLow.connect(g);
      trackNodes.fire = { gain: g };
    }

    // 3. Ruisseau d'alpage
    {
      const g = audioCtx.createGain();
      g.gain.value = 0;
      g.connect(comp);
      const revSend = audioCtx.createGain();
      revSend.gain.value = 0.24;
      g.connect(revSend);
      revSend.connect(reverbNode);
      const lpSmooth = audioCtx.createBiquadFilter();
      lpSmooth.type = 'lowpass';
      lpSmooth.frequency.value = 2600;
      lpSmooth.Q.value = 0.7;
      lpSmooth.connect(g);

      const bp1 = audioCtx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = 675;
      bp1.Q.value = 2.0;
      const lfo1 = audioCtx.createOscillator();
      const lfo1G = audioCtx.createGain();
      lfo1.frequency.value = 0.19;
      lfo1G.gain.value = 225;
      lfo1.connect(lfo1G);
      lfo1G.connect(bp1.frequency);
      lfo1.start();

      const bp2 = audioCtx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 1500;
      bp2.Q.value = 2.1;
      const lfo2 = audioCtx.createOscillator();
      const lfo2G = audioCtx.createGain();
      lfo2.frequency.value = 0.27;
      lfo2G.gain.value = 400;
      lfo2.connect(lfo2G);
      lfo2G.connect(bp2.frequency);
      lfo2.start();

      const g1 = audioCtx.createGain();
      g1.gain.value = 0.75;
      const g2 = audioCtx.createGain();
      g2.gain.value = 0.45;
      makeLoopSource(pinkBuf).connect(bp1);
      bp1.connect(g1);
      g1.connect(lpSmooth);
      makeLoopSource(brownBuf).connect(bp2);
      bp2.connect(g2);
      g2.connect(lpSmooth);
      trackNodes.stream = { gain: g };
    }

    // 4. Cascade lointaine
    {
      const g = audioCtx.createGain();
      g.gain.value = 0;
      g.connect(comp);
      g.connect(reverbNode);
      const f = audioCtx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 680;
      makeLoopSource(pinkBuf).connect(f);
      f.connect(g);
      trackNodes.waterfall = { gain: g };
    }

    // 5. Forêt & Sapins
    {
      const g = audioCtx.createGain();
      g.gain.value = 0;
      g.connect(comp);
      const f = audioCtx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1850;
      f.Q.value = 0.65;
      const pan = audioCtx.createStereoPanner();
      const lfo = audioCtx.createOscillator();
      const lfoG = audioCtx.createGain();
      lfo.frequency.value = 0.08;
      lfoG.gain.value = 0.55;
      lfo.connect(lfoG);
      lfoG.connect(pan.pan);
      lfo.start();
      makeLoopSource(pinkBuf).connect(f);
      f.connect(pan);
      pan.connect(g);
      trackNodes.forest = { gain: g };
    }

    // 6. Pluie fine
    {
      const g = audioCtx.createGain();
      g.gain.value = 0;
      g.connect(comp);
      const f = audioCtx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 2400;
      f.Q.value = 0.55;
      makeLoopSource(pinkBuf).connect(f);
      f.connect(g);
      trackNodes.rain = { gain: g };
    }

    // 7–10. Pistes événementielles
    ['birds', 'crickets', 'thunder', 'chimes'].forEach((id) => {
      const g = audioCtx.createGain();
      g.gain.value = 0;
      g.connect(comp);
      g.connect(reverbNode);
      trackNodes[id] = { gain: g };
    });

    mixState.initialized = true;
    applyAllTrackGains(0.45);
    updateAudioHudIcon();
    startNatureEventLoop();

    if (getEffectiveTrackVol('birds') > 0.01) {
      setTimeout(() => {
        if (getEffectiveTrackVol('birds') > 0.01) triggerBirdSong();
      }, 650);
    }
    if (getEffectiveTrackVol('thunder') > 0.05) {
      setTimeout(() => {
        if (getEffectiveTrackVol('thunder') > 0.05) triggerDistantThunder();
      }, 950);
    }
  }

  // --- MOTEUR MUSICAL CONTEMPLATIF (PIANO FEUTRÉ + NAPPES) ---
  function playFeltPiano(midi, vel = 0.55, dur = 3.2) {
    if (!mixState.initialized || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const freq = midiToFreq(midi);
    const pan = audioCtx.createStereoPanner();
    pan.pan.value = Math.max(-0.55, Math.min(0.55, (midi - 62) * 0.022));

    const lpf = audioCtx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(Math.min(2600, freq * (2.6 + vel * 2.0)), now);
    lpf.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 1.15), now + dur * 0.85);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vel * 0.28, now + 0.022);
    env.gain.exponentialRampToValueAtTime(vel * 0.10, now + 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const o1 = audioCtx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = freq;
    const o2 = audioCtx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = freq;
    const g2 = audioCtx.createGain();
    g2.gain.value = 0.28;
    const o3 = audioCtx.createOscillator();
    o3.type = 'sine';
    o3.frequency.value = freq * 2;
    const g3 = audioCtx.createGain();
    g3.gain.setValueAtTime(0.11, now);
    g3.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    o1.connect(lpf);
    o2.connect(g2);
    g2.connect(lpf);
    o3.connect(g3);
    g3.connect(lpf);
    lpf.connect(env);
    env.connect(pan);
    pan.connect(musicBus);

    o1.start(now);
    o2.start(now);
    o3.start(now);
    o1.stop(now + dur + 0.1);
    o2.stop(now + dur + 0.1);
    o3.stop(now + dur + 0.1);
  }

  function playWarmPad(midis, dur = 7.5, vel = 0.16) {
    if (!mixState.initialized || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const lpf = audioCtx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 540;
    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vel, now + 3.2);
    env.gain.setValueAtTime(vel, now + dur - 2.6);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    lpf.connect(env);
    env.connect(musicBus);

    midis.forEach((m) => {
      [-4, 4].forEach((det) => {
        const o = audioCtx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = midiToFreq(m);
        o.detune.value = det;
        o.connect(lpf);
        o.start(now);
        o.stop(now + dur + 0.2);
      });
    });
  }

  const musicState = {
    playing: false,
    trackIdx: 0,
    pauseBetween: true,
    timers: [],
    inContemplativePause: false
  };

  function clearMusicTimers() {
    musicState.timers.forEach((t) => clearTimeout(t));
    musicState.timers = [];
  }

  function updateMusicUI() {
    const tr = MUSIC_TRACKS[musicState.trackIdx];
    const btn = document.getElementById('btn-music-play');
    const status = document.getElementById('music-status-label');
    const pill = document.getElementById('now-playing-pill');
    const npTitle = document.getElementById('np-title');
    const npPP = document.getElementById('np-playpause');

    document.querySelectorAll('.track-btn').forEach((b) => {
      b.classList.toggle('active', parseInt(b.dataset.track, 10) === musicState.trackIdx);
    });

    if (musicState.playing) {
      btn.textContent = '⏸️ Pause';
      npPP.textContent = '⏸️';
      pill.classList.remove('hidden');
      if (musicState.inContemplativePause) {
        status.textContent = 'Pause contemplative... la nature respire';
        npTitle.textContent = 'Silence contemplatif...';
      } else {
        status.textContent = `En lecture : ${tr.title}`;
        npTitle.textContent = tr.title;
      }
    } else {
      btn.textContent = '▶️ Lecture';
      npPP.textContent = '▶️';
      status.textContent = `En pause · ${tr.title}`;
      pill.classList.add('hidden');
    }
  }

  function playCurrentTrack() {
    clearMusicTimers();
    init();
    musicState.playing = true;
    musicState.inContemplativePause = false;
    const tr = MUSIC_TRACKS[musicState.trackIdx];
    const beatMs = (60 / tr.bpm) * 1000;
    updateMusicUI();

    tr.events.forEach((ev) => {
      const rubato = (Math.random() - 0.5) * 90;
      const tid = setTimeout(() => {
        if (!musicState.playing) return;
        if (ev.pad) playWarmPad(ev.pad, ev.d * 1.6, 0.13);
        ev.n.forEach((m, idx) => {
          setTimeout(() => {
            if (musicState.playing) playFeltPiano(m, ev.v * (0.9 + Math.random() * 0.2), ev.d);
          }, idx * (35 + Math.random() * 25));
        });
      }, Math.max(0, ev.b * beatMs + rubato));
      musicState.timers.push(tid);
    });

    const endTid = setTimeout(() => {
      if (!musicState.playing) return;
      musicState.trackIdx = (musicState.trackIdx + 1) % MUSIC_TRACKS.length;
      if (musicState.pauseBetween) {
        musicState.inContemplativePause = true;
        updateMusicUI();
        const pauseMs = (12 + Math.random() * 10) * 1000;
        musicState.timers.push(
          setTimeout(() => {
            if (musicState.playing) playCurrentTrack();
          }, pauseMs)
        );
      } else {
        playCurrentTrack();
      }
    }, tr.lengthBeats * beatMs);
    musicState.timers.push(endTid);
  }

  function stopMusic() {
    musicState.playing = false;
    musicState.inContemplativePause = false;
    clearMusicTimers();
    updateMusicUI();
  }

  // --- CONSTRUCTION DE LA TABLE DE MIXAGE UI ---
  const mixerGrid = document.getElementById('mixer-grid');
  TRACK_DEFS.forEach((t) => {
    const card = document.createElement('div');
    card.className = 'bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 flex items-center gap-3';
    card.innerHTML = `
      <button data-tid="${t.id}" class="mix-toggle w-8 h-8 rounded-lg flex items-center justify-center text-base ${
        t.def > 0 ? 'bg-amber-400/20 border border-amber-400/40' : 'bg-white/5 border border-white/10 opacity-50'
      }" title="Activer / Couper">${t.icon}</button>
      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between mb-1">
          <div class="flex items-center gap-1.5 truncate">
            <span id="led-${t.id}" class="w-1.5 h-1.5 rounded-full ${t.def > 0 ? 'led-active' : 'led-idle'}"></span>
            <span class="text-xs font-medium text-white/90 truncate">${t.name}</span>
          </div>
          <span id="val-${t.id}" class="text-[11px] font-mono text-amber-300">${t.def}%</span>
        </div>
        <input id="sl-${t.id}" data-tid="${t.id}" type="range" min="0" max="100" value="${t.def}" class="mix-slider w-full" />
      </div>
    `;
    mixerGrid.appendChild(card);
  });

  function syncMixerUI() {
    TRACK_DEFS.forEach((t) => {
      const st = mixState.tracks[t.id];
      const pct = Math.round(st.vol * 100);
      const sl = document.getElementById(`sl-${t.id}`);
      const val = document.getElementById(`val-${t.id}`);
      const led = document.getElementById(`led-${t.id}`);
      const btn = mixerGrid.querySelector(`.mix-toggle[data-tid="${t.id}"]`);
      if (sl) sl.value = pct;
      if (val) val.textContent = `${pct}%`;
      const isOn = st.enabled && pct > 0;
      if (led) {
        led.classList.toggle('led-active', isOn);
        led.classList.toggle('led-idle', !isOn);
      }
      if (btn) {
        btn.className = `mix-toggle w-8 h-8 rounded-lg flex items-center justify-center text-base ${
          isOn ? 'bg-amber-400/20 border border-amber-400/40' : 'bg-white/5 border border-white/10 opacity-50'
        }`;
      }
    });
    document.getElementById('slider-music').value = Math.round(mixState.musicVol * 100);
    document.getElementById('val-music').textContent = `${Math.round(mixState.musicVol * 100)}%`;
  }

  mixerGrid.addEventListener('input', (e) => {
    if (!e.target.classList.contains('mix-slider')) return;
    init();
    const id = e.target.dataset.tid;
    const v = parseInt(e.target.value, 10) / 100;
    const prev = mixState.tracks[id].vol;
    mixState.tracks[id].vol = v;
    mixState.tracks[id].enabled = v > 0;
    if (id === 'birds' && v > 0.01) {
      manualBirdsOverride = true;
      if (prev <= 0.01) {
        setTimeout(() => {
          if (getEffectiveTrackVol('birds') > 0.01) triggerBirdSong();
        }, 550);
      }
    }
    if (id === 'thunder' && v > 0.05 && prev <= 0.05) {
      setTimeout(() => {
        if (getEffectiveTrackVol('thunder') > 0.05) triggerDistantThunder();
      }, 850);
    }
    syncMixerUI();
    applyAllTrackGains(0.12);
  });

  mixerGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.mix-toggle');
    if (!btn) return;
    init();
    const id = btn.dataset.tid;
    const st = mixState.tracks[id];
    st.enabled = !st.enabled;
    if (st.enabled && st.vol === 0) st.vol = 0.45;
    if (id === 'birds' && st.enabled) {
      manualBirdsOverride = true;
      setTimeout(() => {
        if (getEffectiveTrackVol('birds') > 0.01) triggerBirdSong();
      }, 550);
    }
    if (id === 'thunder' && st.enabled) {
      setTimeout(() => {
        if (getEffectiveTrackVol('thunder') > 0.05) triggerDistantThunder();
      }, 850);
    }
    syncMixerUI();
    applyAllTrackGains(0.15);
  });

  document.querySelectorAll('.apreset-btn').forEach((b) => {
    b.addEventListener('click', () => {
      init();
      const p = AUDIO_PRESETS[b.dataset.apreset];
      TRACK_DEFS.forEach((t) => {
        mixState.tracks[t.id].vol = (p[t.id] || 0) / 100;
        mixState.tracks[t.id].enabled = (p[t.id] || 0) > 0;
      });
      mixState.musicVol = (p.music || 0) / 100;
      if (p.music > 0 && !musicState.playing) playCurrentTrack();
      else if (p.music === 0 && musicState.playing) stopMusic();
      document.querySelectorAll('.apreset-btn').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      syncMixerUI();
      applyAllTrackGains(0.8);
      showToast(`🎧 Ambiance « ${b.textContent.trim()} » appliquée`);
    });
  });

  document.getElementById('btn-master-mute').addEventListener('click', () => {
    init();
    mixState.muted = !mixState.muted;
    applyAllTrackGains(0.12);
    updateAudioHudIcon();
  });

  document.getElementById('slider-master').addEventListener('input', (e) => {
    init();
    mixState.masterVol = parseInt(e.target.value, 10) / 100;
    document.getElementById('val-master').textContent = `${e.target.value}%`;
    applyAllTrackGains(0.1);
    updateAudioHudIcon();
  });

  document.getElementById('chk-daynight-sync').addEventListener('change', (e) => {
    mixState.syncDayNight = e.target.checked;
    if (mixState.syncDayNight) manualBirdsOverride = false;
    applyAllTrackGains(0.25);
  });

  document.getElementById('slider-music').addEventListener('input', (e) => {
    init();
    mixState.musicVol = parseInt(e.target.value, 10) / 100;
    document.getElementById('val-music').textContent = `${e.target.value}%`;
    applyAllTrackGains(0.1);
  });

  document.getElementById('chk-music-pauses').addEventListener('change', (e) => {
    musicState.pauseBetween = e.target.checked;
  });

  document.getElementById('btn-music-play').addEventListener('click', () => {
    musicState.playing ? stopMusic() : playCurrentTrack();
  });
  document.getElementById('np-playpause').addEventListener('click', () => {
    musicState.playing ? stopMusic() : playCurrentTrack();
  });
  document.getElementById('btn-music-next').addEventListener('click', () => {
    musicState.trackIdx = (musicState.trackIdx + 1) % MUSIC_TRACKS.length;
    playCurrentTrack();
  });
  document.getElementById('np-next').addEventListener('click', () => {
    musicState.trackIdx = (musicState.trackIdx + 1) % MUSIC_TRACKS.length;
    playCurrentTrack();
  });
  document.getElementById('btn-music-prev').addEventListener('click', () => {
    musicState.trackIdx = (musicState.trackIdx - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
    playCurrentTrack();
  });
  document.querySelectorAll('.track-btn').forEach((b) => {
    b.addEventListener('click', () => {
      musicState.trackIdx = parseInt(b.dataset.track, 10);
      playCurrentTrack();
    });
  });

  function update(dt) {
    audioSyncTimer += dt;
    if (audioSyncTimer > 0.4) {
      audioSyncTimer = 0;
      if (mixState.initialized) applyAllTrackGains(0.35);
    }
  }

  return {
    init,
    applyAllTrackGains,
    getRainVolume: () => (mixState.tracks.rain.enabled ? mixState.tracks.rain.vol : 0),
    update
  };
}
