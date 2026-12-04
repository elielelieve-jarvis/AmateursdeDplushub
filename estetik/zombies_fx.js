import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// =========================================================
// 1. MOTEUR AUDIO PROCÉDAL HAUTE PUISSANCE (33 ARMES + FX)
// =========================================================
export function createZombieAudioFX() {
  let ac = null;
  let masterOut = null;
  let noiseBuf = null;
  const distCurves = new Map();

  const ensure = () => {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ac.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-14, ac.currentTime);
        comp.knee.setValueAtTime(18, ac.currentTime);
        comp.ratio.setValueAtTime(6, ac.currentTime);
        comp.attack.setValueAtTime(0.002, ac.currentTime);
        comp.release.setValueAtTime(0.16, ac.currentTime);

        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.92, ac.currentTime);
        comp.connect(gain);
        gain.connect(ac.destination);
        masterOut = comp;

        const len = Math.floor(ac.sampleRate * 2.0);
        noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };

  function getDistortion(amount = 40) {
    if (distCurves.has(amount)) return distCurves.get(amount);
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    distCurves.set(amount, curve);
    return curve;
  }

  function playNoise(a, now, { dur = 0.14, filter = "lowpass", fStart = 2000, fEnd = 400, q = 1, gain = 0.3, dist = 0, delay = 0 }) {
    const src = a.createBufferSource();
    src.buffer = noiseBuf;
    const startOff = Math.random() * 0.4;

    const flt = a.createBiquadFilter();
    flt.type = filter;
    flt.frequency.setValueAtTime(fStart, now + delay);
    if (fEnd && fEnd !== fStart) flt.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + delay + dur);
    flt.Q.setValueAtTime(q, now + delay);

    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, now + delay);
    g.gain.linearRampToValueAtTime(gain, now + delay + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);

    if (dist > 0) {
      const ws = a.createWaveShaper();
      ws.curve = getDistortion(dist);
      src.connect(flt); flt.connect(ws); ws.connect(g);
    } else {
      src.connect(flt); flt.connect(g);
    }
    g.connect(masterOut);
    src.start(now + delay, startOff, Math.min(1.9, dur + 0.03));
  }

  function playTone(a, now, { type = "sine", fStart = 180, fEnd = 40, dur = 0.18, gain = 0.35, dist = 0, delay = 0 }) {
    const osc = a.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, now + delay);
    if (fEnd && fEnd !== fStart) osc.frequency.exponentialRampToValueAtTime(Math.max(15, fEnd), now + delay + dur);

    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, now + delay);
    g.gain.linearRampToValueAtTime(gain, now + delay + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);

    if (dist > 0) {
      const ws = a.createWaveShaper();
      ws.curve = getDistortion(dist);
      osc.connect(ws); ws.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(masterOut);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.03);
  }

  return {
    // --- ARMES (33 MODÈLES) ---
    shoot(w, isPap = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const shape = w.shape || "pistol";

      if (isPap) {
        playTone(a, now, { type: "triangle", fStart: 1650, fEnd: 420, dur: 0.14, gain: 0.18 });
      }

      if (shape === "raygun" || shape === "raygun2") {
        const mk2 = shape === "raygun2";
        const osc = a.createOscillator();
        const lfo = a.createOscillator();
        const lfoG = a.createGain();
        const g = a.createGain();
        osc.type = mk2 ? "sawtooth" : "sine";
        osc.frequency.setValueAtTime(mk2 ? 1950 : 1450, now);
        osc.frequency.exponentialRampToValueAtTime(mk2 ? 260 : 170, now + (mk2 ? 0.15 : 0.24));
        lfo.frequency.setValueAtTime(mk2 ? 55 : 34, now);
        lfoG.gain.setValueAtTime(mk2 ? 180 : 260, now);
        lfo.connect(lfoG); lfoG.connect(osc.frequency);
        g.gain.setValueAtTime(0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (mk2 ? 0.16 : 0.25));
        osc.connect(g); g.connect(masterOut);
        osc.start(now); lfo.start(now);
        osc.stop(now + 0.26); lfo.stop(now + 0.26);
        playTone(a, now, { type: "triangle", fStart: 320, fEnd: 70, dur: 0.14, gain: 0.25 });
        return;
      }

      if (shape === "wunderwaffe") {
        playTone(a, now, { type: "sawtooth", fStart: 2400, fEnd: 280, dur: 0.34, gain: 0.34, dist: 90 });
        playTone(a, now, { type: "square", fStart: 920, fEnd: 110, dur: 0.28, gain: 0.24, dist: 60, delay: 0.03 });
        playNoise(a, now, { dur: 0.32, filter: "bandpass", fStart: 4200, fEnd: 1100, q: 3, gain: 0.42, dist: 50 });
        return;
      }

      if (shape === "zeus") {
        playTone(a, now, { type: "sine", fStart: 135, fEnd: 20, dur: 0.52, gain: 0.85, dist: 35 });
        playNoise(a, now, { dur: 0.46, filter: "lowpass", fStart: 1600, fEnd: 140, gain: 0.65, dist: 45 });
        playTone(a, now, { type: "sawtooth", fStart: 420, fEnd: 38, dur: 0.36, gain: 0.35, dist: 70 });
        return;
      }

      if (shape === "cryo") {
        playNoise(a, now, { dur: 0.18, filter: "highpass", fStart: 2800, fEnd: 1200, gain: 0.26 });
        playTone(a, now, { type: "sine", fStart: 2200, fEnd: 1350, dur: 0.16, gain: 0.18 });
        playTone(a, now, { type: "triangle", fStart: 3100, fEnd: 1850, dur: 0.12, gain: 0.14, delay: 0.03 });
        return;
      }

      if (shape === "flamethrower") {
        playNoise(a, now, { dur: 0.17, filter: "bandpass", fStart: 780, fEnd: 220, q: 1.4, gain: 0.36, dist: 20 });
        playTone(a, now, { type: "sawtooth", fStart: 95, fEnd: 48, dur: 0.14, gain: 0.15 });
        return;
      }

      if (shape === "railgun") {
        playTone(a, now, { type: "sawtooth", fStart: 2600, fEnd: 55, dur: 0.34, gain: 0.42, dist: 85 });
        playTone(a, now, { type: "sine", fStart: 200, fEnd: 26, dur: 0.40, gain: 0.72, dist: 25 });
        playNoise(a, now, { dur: 0.24, filter: "highpass", fStart: 3600, fEnd: 900, gain: 0.36 });
        return;
      }

      if (shape === "fecal") {
        const osc = a.createOscillator();
        const lfo = a.createOscillator();
        const lfoG = a.createGain();
        const flt = a.createBiquadFilter();
        const g = a.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.38);
        lfo.frequency.setValueAtTime(24, now);
        lfoG.gain.setValueAtTime(42, now);
        lfo.connect(lfoG); lfoG.connect(osc.frequency);
        flt.type = "bandpass"; flt.frequency.setValueAtTime(320, now); flt.Q.setValueAtTime(4.5, now);
        g.gain.setValueAtTime(0.65, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
        osc.connect(flt); flt.connect(g); g.connect(masterOut);
        osc.start(now); lfo.start(now); osc.stop(now + 0.41); lfo.stop(now + 0.41);
        playNoise(a, now, { dur: 0.28, filter: "bandpass", fStart: 620, fEnd: 180, q: 3, gain: 0.4 });
        return;
      }

      if (shape === "banana") {
        playTone(a, now, { type: "sine", fStart: 380, fEnd: 1380, dur: 0.11, gain: 0.28 });
        playTone(a, now, { type: "triangle", fStart: 1380, fEnd: 290, dur: 0.12, gain: 0.24, delay: 0.09 });
        return;
      }

      if (shape === "trailpole") {
        playNoise(a, now, { dur: 0.10, filter: "bandpass", fStart: 3200, fEnd: 900, q: 2, gain: 0.32 });
        playTone(a, now, { type: "triangle", fStart: 680, fEnd: 220, dur: 0.18, gain: 0.34, dist: 20 });
        return;
      }

      if (shape === "blackhole") {
        const osc = a.createOscillator();
        const lfo = a.createOscillator();
        const lfoG = a.createGain();
        const g = a.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.52);
        lfo.frequency.setValueAtTime(14, now);
        lfoG.gain.setValueAtTime(95, now);
        lfo.connect(lfoG); lfoG.connect(osc.frequency);
        g.gain.setValueAtTime(0.52, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
        osc.connect(g); g.connect(masterOut);
        osc.start(now); lfo.start(now); osc.stop(now + 0.55); lfo.stop(now + 0.55);
        playTone(a, now, { type: "sine", fStart: 120, fEnd: 18, dur: 0.55, gain: 0.75 });
        return;
      }

      if (shape === "doublebarrel" || shape === "shotgun" || shape === "aa12") {
        const heavy = shape !== "aa12";
        playTone(a, now, { type: "sine", fStart: heavy ? 155 : 135, fEnd: 26, dur: heavy ? 0.30 : 0.20, gain: heavy ? 0.85 : 0.65, dist: 45 });
        playNoise(a, now, { dur: heavy ? 0.28 : 0.19, filter: "lowpass", fStart: 2800, fEnd: 220, gain: heavy ? 0.72 : 0.55, dist: 65 });
        playNoise(a, now, { dur: 0.06, filter: "highpass", fStart: 2600, fEnd: 1200, gain: 0.35 });
        if (shape === "shotgun") {
          playNoise(a, now, { dur: 0.06, filter: "bandpass", fStart: 2400, fEnd: 1600, q: 4, gain: 0.18, delay: 0.18 });
          playNoise(a, now, { dur: 0.06, filter: "bandpass", fStart: 3100, fEnd: 2100, q: 4, gain: 0.18, delay: 0.26 });
        }
        return;
      }

      if (shape === "sniper" || shape === "barrett") {
        const is50 = shape === "barrett";
        playTone(a, now, { type: "sine", fStart: is50 ? 180 : 160, fEnd: is50 ? 22 : 32, dur: is50 ? 0.42 : 0.30, gain: is50 ? 0.92 : 0.78, dist: 55 });
        playNoise(a, now, { dur: is50 ? 0.38 : 0.26, filter: "lowpass", fStart: 4200, fEnd: 260, gain: is50 ? 0.78 : 0.62, dist: 75 });
        playNoise(a, now, { dur: 0.09, filter: "bandpass", fStart: 3400, fEnd: 1500, q: 2, gain: 0.48 });
        playNoise(a, now, { dur: 0.35, filter: "lowpass", fStart: 900, fEnd: 180, gain: 0.22, delay: 0.08 });
        return;
      }

      if (shape === "rpg" || shape === "crossbow") {
        playNoise(a, now, { dur: 0.32, filter: "bandpass", fStart: 1200, fEnd: 320, q: 1.5, gain: 0.45 });
        playTone(a, now, { type: "sawtooth", fStart: 160, fEnd: 42, dur: 0.28, gain: 0.42, dist: 35 });
        return;
      }

      if (shape === "deagle" || shape === "revolver") {
        playTone(a, now, { type: "sine", fStart: 175, fEnd: 38, dur: 0.22, gain: 0.68, dist: 40 });
        playNoise(a, now, { dur: 0.19, filter: "lowpass", fStart: 3200, fEnd: 350, gain: 0.56, dist: 55 });
        playTone(a, now, { type: "triangle", fStart: 1200, fEnd: 450, dur: 0.06, gain: 0.2 });
        return;
      }

      if (shape === "minigun" || shape === "lmg") {
        playTone(a, now, { type: "sawtooth", fStart: shape === "minigun" ? 150 : 165, fEnd: 42, dur: 0.10, gain: 0.42, dist: 55 });
        playNoise(a, now, { dur: 0.11, filter: "lowpass", fStart: 2600, fEnd: 420, gain: 0.46, dist: 50 });
        return;
      }

      if (shape === "ak47" || shape === "rifle" || shape === "famas") {
        const heavy = w.dmg >= 55;
        playTone(a, now, { type: "sine", fStart: heavy ? 175 : 195, fEnd: 46, dur: 0.12, gain: heavy ? 0.54 : 0.42, dist: 35 });
        playNoise(a, now, { dur: 0.12, filter: "lowpass", fStart: 3200, fEnd: 480, gain: heavy ? 0.48 : 0.38, dist: 45 });
        return;
      }

      playTone(a, now, { type: "triangle", fStart: 220, fEnd: 58, dur: 0.09, gain: 0.36, dist: 25 });
      playNoise(a, now, { dur: 0.09, filter: "lowpass", fStart: 3400, fEnd: 650, gain: 0.34, dist: 30 });
    },

    // --- ACHATS & INTERACTIONS STYLÉS ---
    mysteryBox(isWonder = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      // Grincement du coffre + petit clac du loquet
      playNoise(a, now, { dur: 0.18, filter: "bandpass", fStart: 420, fEnd: 170, q: 4, gain: 0.3 });
      playTone(a, now, { type: "triangle", fStart: 190, fEnd: 95, dur: 0.12, gain: 0.25 });
      // Jingle mystique façon boîte à musique qui monte vers la révélation !
      const notes = isWonder
        ? [523, 622, 740, 880, 1046, 1244, 1568]
        : [440, 523, 659, 587, 784, 988];
      notes.forEach((f, i) => {
        const d = 0.09 + i * 0.085;
        playTone(a, now, { type: "sine", fStart: f, fEnd: f * 1.01, dur: 0.32, gain: 0.22, delay: d });
        playTone(a, now, { type: "triangle", fStart: f * 2, fEnd: f * 2, dur: 0.22, gain: 0.1, delay: d });
      });
      // Accord final brillant si arme Miracle / Spéciale !
      if (isWonder) {
        [523, 784, 1046, 1568].forEach((f) => {
          playTone(a, now, { type: "triangle", fStart: f, fEnd: f, dur: 0.65, gain: 0.2, delay: 0.68 });
        });
      }
    },

    doorOpen() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      // Verrou qui saute + déblaiement lourd + souffle d'ouverture
      playTone(a, now, { type: "square", fStart: 280, fEnd: 70, dur: 0.11, gain: 0.36, dist: 35 });
      playTone(a, now, { type: "triangle", fStart: 1150, fEnd: 520, dur: 0.10, gain: 0.22, delay: 0.04 });
      playTone(a, now, { type: "sine", fStart: 120, fEnd: 28, dur: 0.45, gain: 0.62, dist: 30, delay: 0.08 });
      playNoise(a, now, { dur: 0.55, filter: "lowpass", fStart: 1250, fEnd: 110, gain: 0.52, dist: 25, delay: 0.08 });
      playTone(a, now, { type: "sine", fStart: 330, fEnd: 660, dur: 0.28, gain: 0.18, delay: 0.24 });
    },

    perkDrink(perk = "jugg") {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      // 1. Décapsulage gazeux "PSSHT !"
      playNoise(a, now, { dur: 0.14, filter: "highpass", fStart: 4200, fEnd: 1800, gain: 0.32 });
      playTone(a, now, { type: "triangle", fStart: 920, fEnd: 1650, dur: 0.05, gain: 0.22 });
      // 2. Double glou-glou
      playTone(a, now, { type: "sine", fStart: 240, fEnd: 460, dur: 0.09, gain: 0.26, delay: 0.14 });
      playTone(a, now, { type: "sine", fStart: 270, fEnd: 520, dur: 0.09, gain: 0.26, delay: 0.26 });
      // 3. Jingle héroïque personnalisé par atout !
      const jingles = {
        jugg:    [262, 330, 392, 523],
        speed:   [440, 554, 659, 880],
        stamina: [392, 494, 587, 784],
        double:  [294, 370, 440, 587],
        revive:  [349, 440, 523, 698]
      };
      const seq = jingles[perk] || jingles.jugg;
      seq.forEach((f, i) => {
        const d = 0.38 + i * 0.085;
        playTone(a, now, { type: "sawtooth", fStart: f, fEnd: f, dur: i === 3 ? 0.42 : 0.14, gain: 0.16, dist: 15, delay: d });
        playTone(a, now, { type: "triangle", fStart: f * 2, fEnd: f * 2, dur: i === 3 ? 0.45 : 0.14, gain: 0.14, delay: d });
      });
    },

    ammoRefill() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      // Caisse claquée + "CHIK-CHAK" de culasse bien gras
      playTone(a, now, { type: "sine", fStart: 150, fEnd: 42, dur: 0.14, gain: 0.48, dist: 20 });
      playNoise(a, now, { dur: 0.07, filter: "bandpass", fStart: 2600, fEnd: 1600, q: 4, gain: 0.34, delay: 0.09 });
      playNoise(a, now, { dur: 0.08, filter: "bandpass", fStart: 3600, fEnd: 2200, q: 4, gain: 0.38, delay: 0.19 });
      playTone(a, now, { type: "triangle", fStart: 660, fEnd: 880, dur: 0.16, gain: 0.22, delay: 0.24 });
    },

    packAPunch() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      // Turbine sci-fi qui monte + coup de forge + fanfare cosmique !
      playTone(a, now, { type: "sawtooth", fStart: 160, fEnd: 1180, dur: 0.42, gain: 0.28, dist: 50 });
      playTone(a, now, { type: "sine", fStart: 165, fEnd: 26, dur: 0.36, gain: 0.72, dist: 40, delay: 0.38 });
      playNoise(a, now, { dur: 0.25, filter: "bandpass", fStart: 2200, fEnd: 500, q: 2, gain: 0.42, delay: 0.38 });
      [523, 659, 784, 1046, 1318].forEach((f, i) => {
        playTone(a, now, { type: "triangle", fStart: f, fEnd: f * 1.005, dur: 0.65, gain: 0.2, delay: 0.44 + i * 0.04 });
      });
    },

    // --- BONUS AU SOL (LA BOOOOOMBE, MORT INSTANTANÉE, DOUBLE POINTS, MAX AMMO) ---
    powerup(type) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;

      if (type === "nuke") {
        // Sifflement de bombe qui tombe -> MÉGA KABOOOOOOOOM THERMONUCLÉAIRE !
        playTone(a, now, { type: "sine", fStart: 1250, fEnd: 240, dur: 0.22, gain: 0.28 });
        // Impact sub-basse titanesque
        playTone(a, now, { type: "sine", fStart: 125, fEnd: 15, dur: 1.35, gain: 1.0, dist: 60, delay: 0.20 });
        playTone(a, now, { type: "sawtooth", fStart: 75, fEnd: 18, dur: 1.05, gain: 0.55, dist: 80, delay: 0.20 });
        // Grondement apocalyptique + déflagration large bande
        playNoise(a, now, { dur: 1.45, filter: "lowpass", fStart: 2600, fEnd: 75, gain: 0.92, dist: 70, delay: 0.20 });
        playNoise(a, now, { dur: 0.85, filter: "bandpass", fStart: 900, fEnd: 140, q: 1.2, gain: 0.58, dist: 45, delay: 0.28 });
        // Petit sifflement d'acouphène cinématique léger
        playTone(a, now, { type: "sine", fStart: 2450, fEnd: 2300, dur: 0.95, gain: 0.08, delay: 0.24 });
        return;
      }

      if (type === "insta") {
        // Gong funèbre grave + lame qui tranche l'air "SHING !"
        playTone(a, now, { type: "sawtooth", fStart: 110, fEnd: 52, dur: 0.72, gain: 0.45, dist: 50 });
        playTone(a, now, { type: "triangle", fStart: 116, fEnd: 55, dur: 0.72, gain: 0.35, dist: 30 });
        playNoise(a, now, { dur: 0.22, filter: "highpass", fStart: 3200, fEnd: 1800, gain: 0.38, delay: 0.06 });
        playTone(a, now, { type: "sine", fStart: 2600, fEnd: 1900, dur: 0.35, gain: 0.22, delay: 0.06 });
        return;
      }

      if (type === "double") {
        // Cascade de pièces d'or arcade ultra-satisfaisante !
        const notes = [880, 1175, 1318, 1760, 2093, 2637];
        notes.forEach((f, i) => {
          playTone(a, now, { type: "sine", fStart: f, fEnd: f * 1.02, dur: 0.28, gain: 0.24, delay: i * 0.06 });
          playTone(a, now, { type: "triangle", fStart: f * 1.5, fEnd: f * 1.5, dur: 0.18, gain: 0.1, delay: i * 0.06 });
        });
        return;
      }

      // maxammo : double rechargement mécanique + accord héroïque
      playNoise(a, now, { dur: 0.08, filter: "bandpass", fStart: 2500, fEnd: 1500, q: 3.5, gain: 0.35 });
      playNoise(a, now, { dur: 0.09, filter: "bandpass", fStart: 3500, fEnd: 2100, q: 3.5, gain: 0.38, delay: 0.10 });
      [440, 554, 659, 880].forEach((f, i) => {
        playTone(a, now, { type: "triangle", fStart: f, fEnd: f, dur: 0.45, gain: 0.22, delay: 0.18 + i * 0.04 });
      });
    },

    explode(style = "fire") {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      if (style === "vortex") {
        playTone(a, now, { type: "sine", fStart: 90, fEnd: 18, dur: 0.55, gain: 0.85, dist: 40 });
        playNoise(a, now, { dur: 0.45, filter: "bandpass", fStart: 900, fEnd: 120, q: 2.5, gain: 0.55 });
      } else {
        playTone(a, now, { type: "sine", fStart: 120, fEnd: 22, dur: 0.42, gain: 0.8, dist: 45 });
        playNoise(a, now, { dur: 0.38, filter: "lowpass", fStart: 1400, fEnd: 120, gain: 0.65, dist: 55 });
      }
    },

    sprintScream() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      playTone(a, now, { type: "sawtooth", fStart: 540, fEnd: 920, dur: 0.24, gain: 0.22, dist: 70 });
      playTone(a, now, { type: "sawtooth", fStart: 920, fEnd: 310, dur: 0.32, gain: 0.2, dist: 70, delay: 0.22 });
    },

    countdownBeep(isGo = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      playTone(a, now, { type: "sine", fStart: isGo ? 880 : 520, fEnd: isGo ? 880 : 520, dur: isGo ? 0.25 : 0.14, gain: 0.28 });
    },
    hit(head) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      playTone(a, now, { type: head ? "sine" : "triangle", fStart: head ? 1320 : 640, fEnd: head ? 1850 : 340, dur: 0.08, gain: 0.22 });
    },
    buy() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      [523, 659, 784].forEach((f, i) => playTone(a, now, { type: "triangle", fStart: f, fEnd: f, dur: 0.14, gain: 0.22, delay: i * 0.06 }));
    },
    repairPlank() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      playTone(a, now, { type: "square", fStart: 220, fEnd: 85, dur: 0.09, gain: 0.26 });
      playNoise(a, now, { dur: 0.06, filter: "bandpass", fStart: 900, fEnd: 400, gain: 0.22 });
    },
    woodBreak() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      playNoise(a, now, { dur: 0.14, filter: "bandpass", fStart: 850, fEnd: 260, q: 1.5, gain: 0.32, dist: 25 });
    },
    wave() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      [140, 175, 125].forEach((f, i) => playTone(a, now, { type: "sawtooth", fStart: f, fEnd: f * 0.85, dur: 0.38, gain: 0.2, delay: i * 0.22 }));
    },
    hurt() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      playTone(a, now, { type: "sawtooth", fStart: 140, fEnd: 44, dur: 0.22, gain: 0.32, dist: 35 });
    },
    knife() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      playNoise(a, now, { dur: 0.13, filter: "bandpass", fStart: 2800, fEnd: 700, q: 2, gain: 0.34 });
    }
  };
}

// =========================================================
// 2. SYSTÈME D'EFFETS VISUELS 3D & PARTICULES (60 FPS)
// =========================================================
export function createZombieVFX(scene, camera) {
  const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const unitRingGeo = new THREE.TorusGeometry(1, 0.14, 6, 14);
  const unitSphereGeo = new THREE.SphereGeometry(1, 10, 8);
  const particleGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

  const beams = [];
  const rings = [];
  const spheres = [];
  const particles = [];

  const muzzleLight = new THREE.PointLight(0xff7b00, 0, 14, 1.8);
  muzzleLight.position.set(0.25, -0.1, -1.0);
  camera.add(muzzleLight);
  let muzzleLightUntil = 0;

  const upAxis = new THREE.Vector3(0, 1, 0);

  function addCylinderBeam(p1, p2, radius, colorHex, dur = 130, opacity = 0.92) {
    const dir = p2.clone().sub(p1);
    const len = dir.length();
    if (len < 0.05) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(unitCylGeo, mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.scale.set(radius, len, radius);
    mesh.quaternion.setFromUnitVectors(upAxis, dir.normalize());
    scene.add(mesh);
    beams.push({ mesh, bornAt: performance.now(), dur, baseOp: opacity });
  }

  function addRing(pos, dir, startR, endR, colorHex, dur = 260, speed = 0) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(unitRingGeo, mat);
    mesh.position.copy(pos);
    mesh.lookAt(pos.clone().add(dir));
    mesh.scale.set(startR, startR, startR);
    scene.add(mesh);
    rings.push({ mesh, dir: dir.clone().normalize(), startR, endR, speed, bornAt: performance.now(), dur });
  }

  function addSphereBurst(pos, startR, endR, colorHex, dur = 320, rise = 0, additive = true) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    const mesh = new THREE.Mesh(unitSphereGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.set(startR, startR, startR);
    scene.add(mesh);
    spheres.push({ mesh, startR, endR, rise, bornAt: performance.now(), dur });
  }

  function spawnParticles(origin, count, colorHex, speed = 6, dur = 420, gravity = 14) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
      const mesh = new THREE.Mesh(particleGeo, mat);
      mesh.position.copy(origin);
      const sc = 0.65 + Math.random() * 1.1;
      mesh.scale.set(sc, sc, sc);
      scene.add(mesh);
      particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed * 2,
          (0.3 + Math.random() * 0.9) * speed,
          (Math.random() - 0.5) * speed * 2
        ),
        gravity,
        bornAt: performance.now(),
        dur: dur * (0.7 + Math.random() * 0.5)
      });
    }
  }

  function spawnLightningArc(p1, p2, colorHex = 0x38bdf8, segs = 6, jitter = 0.42, dur = 210) {
    let prev = p1.clone();
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const next = p1.clone().lerp(p2, t);
      if (i < segs) {
        next.x += (Math.random() - 0.5) * jitter * 2;
        next.y += (Math.random() - 0.5) * jitter * 2;
        next.z += (Math.random() - 0.5) * jitter * 2;
      }
      addCylinderBeam(prev, next, 0.036, colorHex, dur, 0.95);
      addCylinderBeam(prev, next, 0.015, 0xffffff, dur, 1.0);
      prev = next;
    }
  }

  return {
    flashMuzzle(colorHex, intensity = 16) {
      muzzleLight.color.set(colorHex || 0xff6a00);
      muzzleLight.intensity = intensity;
      muzzleLightUntil = performance.now() + 65;
    },

    spawnShotFX(from, to, w, isPap = false) {
      const dir = to.clone().sub(from);
      const dist = dir.length();
      if (dist < 0.1) return;
      const nDir = dir.clone().normalize();
      const shape = w?.shape || "pistol";

      const papCol = 0xe879f9;
      const fireOuter = isPap ? papCol : 0xff3b00;
      const fireCore = isPap ? 0xfef08a : 0xffb703;

      if (shape === "raygun" || shape === "raygun2") {
        const col = isPap ? papCol : (shape === "raygun" ? 0x4ade80 : 0x22d3ee);
        addCylinderBeam(from, to, 0.04, col, 180, 0.9);
        addCylinderBeam(from, to, 0.016, 0xffffff, 150, 1.0);
        const steps = Math.min(6, Math.max(2, Math.floor(dist / 3)));
        for (let i = 1; i <= steps; i++) {
          const pt = from.clone().lerp(to, i / (steps + 1));
          addRing(pt, nDir, 0.09, 0.34, col, 240, 6);
        }
        return;
      }

      if (shape === "wunderwaffe") {
        spawnLightningArc(from, to, isPap ? papCol : 0x38bdf8, 8, 0.45, 240);
        spawnParticles(to, 8, 0x7dd3fc, 5.5, 340, 4);
        return;
      }

      if (shape === "zeus") {
        const col = isPap ? papCol : 0xbae6fd;
        for (let i = 0; i < 4; i++) {
          const pt = from.clone().addScaledVector(nDir, 0.9 + i * 1.4);
          addRing(pt, nDir, 0.25 + i * 0.18, 1.6 + i * 0.55, col, 320, 14);
        }
        addCylinderBeam(from, to, 0.09, col, 160, 0.45);
        return;
      }

      if (shape === "cryo") {
        const col = isPap ? papCol : 0x67e8f9;
        addCylinderBeam(from, to, 0.036, col, 150, 0.85);
        spawnParticles(to, 6, 0xa5f3fc, 4.5, 420, 6);
        return;
      }

      if (shape === "flamethrower") {
        const count = 4;
        for (let i = 1; i <= count; i++) {
          const pt = from.clone().lerp(to, i / count);
          pt.x += (Math.random() - 0.5) * 0.45;
          pt.y += (Math.random() - 0.5) * 0.35;
          pt.z += (Math.random() - 0.5) * 0.45;
          const col = i % 2 === 0 ? 0xf97316 : (isPap ? papCol : 0xfacc15);
          addSphereBurst(pt, 0.18, 0.72, col, 240, 2.2, true);
        }
        return;
      }

      if (shape === "railgun") {
        const col = isPap ? 0xfacc15 : 0xc084fc;
        addCylinderBeam(from, to, 0.085, col, 320, 0.92);
        addCylinderBeam(from, to, 0.03, 0xffffff, 260, 1.0);
        const steps = Math.min(7, Math.max(2, Math.floor(dist / 4)));
        for (let i = 1; i <= steps; i++) {
          addRing(from.clone().lerp(to, i / (steps + 1)), nDir, 0.12, 0.48, col, 340, 0);
        }
        return;
      }

      if (shape === "fecal") {
        addCylinderBeam(from, to, 0.065, 0x78350f, 220, 0.9);
        addCylinderBeam(from, to, 0.035, 0x84cc16, 200, 0.85);
        addSphereBurst(to, 0.4, 2.2, 0x84cc16, 460, 0.8, false);
        spawnParticles(to, 12, 0x78350f, 6.5, 520, 12);
        return;
      }

      if (shape === "banana") {
        addCylinderBeam(from, to, 0.036, 0xfacc15, 160, 0.95);
        spawnParticles(to, 6, 0xfef08a, 5, 360, 10);
        return;
      }

      if (shape === "trailpole") {
        addCylinderBeam(from, to, 0.04, isPap ? papCol : 0x00d4ff, 190, 0.95);
        addCylinderBeam(from, to, 0.015, 0xffffff, 150, 1.0);
        return;
      }

      if (shape === "blackhole") {
        addCylinderBeam(from, to, 0.05, 0xa855f7, 240, 0.9);
        addSphereBurst(to, 0.2, 1.6, 0x050509, 680, 0, false);
        addRing(to, new THREE.Vector3(0, 1, 0), 0.4, 3.2, 0xa855f7, 680, 0);
        addRing(to, nDir, 0.3, 2.6, 0x00d4ff, 620, 0);
        spawnParticles(to, 16, 0xc084fc, 8, 600, -3);
        return;
      }

      const isSniper = shape === "sniper" || shape === "barrett";
      const isShotgun = shape === "doublebarrel" || shape === "shotgun" || shape === "aa12";
      const isHeavy = isSniper || shape === "lmg" || shape === "minigun" || shape === "deagle" || shape === "revolver" || shape === "rpg";

      const outerR = isSniper ? 0.056 : (isShotgun ? 0.034 : (isHeavy ? 0.036 : 0.024));
      const innerR = outerR * 0.44;
      const dur = isSniper ? 260 : (isShotgun ? 155 : (isHeavy ? 145 : 115));

      addCylinderBeam(from, to, outerR, fireOuter, dur, 0.9);
      addCylinderBeam(from, to, innerR, fireCore, dur * 0.85, 1.0);

      if (isSniper) {
        addRing(from.clone().addScaledVector(nDir, 1.2), nDir, 0.10, 0.55, fireCore, 240, 4);
      }
    },

    spawnChainLightning(p1, p2) {
      spawnLightningArc(p1, p2, 0x38bdf8, 6, 0.5, 260);
    },

    spawnExplosion(pt, radius, colorHex, special = null) {
      if (special === "vortex") {
        addSphereBurst(pt, 0.35, radius * 0.65, 0x090514, 620, 0, false);
        addRing(pt, new THREE.Vector3(0, 1, 0), 0.4, radius * 1.15, 0xa855f7, 620, 0);
        spawnParticles(pt, 14, 0xc084fc, 7, 560, -2);
      } else if (special === "toxic") {
        addSphereBurst(pt, 0.35, radius * 0.85, 0x84cc16, 520, 0.9, false);
        spawnParticles(pt, 12, 0x78350f, 6, 500, 10);
      } else {
        addSphereBurst(pt, 0.35, radius * 0.78, colorHex || 0xf97316, 320, 0.6, true);
        addSphereBurst(pt, 0.2, radius * 0.45, 0xfef08a, 220, 0.4, true);
        spawnParticles(pt, 10, colorHex || 0xf97316, 7.5, 420, 14);
      }
    },

    // Particules festives & onde circulaire pour Boîte Mystère / Atout / Porte / Pack-a-Punch
    spawnSparkleBurst(pt, colorHex = 0xfacc15, count = 18) {
      addRing(pt.clone().add(new THREE.Vector3(0, 0.3, 0)), new THREE.Vector3(0, 1, 0), 0.25, 2.4, colorHex, 460, 0);
      addSphereBurst(pt.clone().add(new THREE.Vector3(0, 0.6, 0)), 0.15, 1.3, colorHex, 340, 1.5, true);
      spawnParticles(pt.clone().add(new THREE.Vector3(0, 0.7, 0)), count, colorHex, 5.5, 650, 4);
    },

    // Grosse onde de choc 3D quand la bombe nucléaire pète !
    spawnNukeShockwave(pt) {
      addSphereBurst(pt, 0.6, 16, 0xffffff, 700, 3.0, true);
      addSphereBurst(pt, 0.4, 12, 0x4ade80, 950, 2.2, true);
      addRing(pt.clone().add(new THREE.Vector3(0, 0.6, 0)), new THREE.Vector3(0, 1, 0), 0.8, 22, 0x86efac, 900, 0);
      addRing(pt.clone().add(new THREE.Vector3(0, 1.4, 0)), new THREE.Vector3(0, 1, 0), 0.4, 15, 0xfef08a, 780, 0);
      spawnParticles(pt.clone().add(new THREE.Vector3(0, 1.0, 0)), 26, 0x4ade80, 11, 950, 8);
    },

    spawnImpact(pt, isZombie = false, colorHex = null) {
      if (isZombie) {
        spawnParticles(pt, 6, colorHex || 0xdc2626, 4.8, 340, 15);
      } else {
        spawnParticles(pt, 4, colorHex || 0xfacc15, 4.2, 240, 16);
      }
    },

    spawnRemoteTracer(from, to, colorHex, radius = 0.032) {
      addCylinderBeam(from, to, radius, colorHex || 0xff4500, 130, 0.88);
    },

    update(dt, now) {
      if (muzzleLightUntil > 0 && now >= muzzleLightUntil) {
        muzzleLight.intensity = 0;
        muzzleLightUntil = 0;
      }

      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        const t = (now - b.bornAt) / b.dur;
        if (t >= 1) {
          scene.remove(b.mesh); b.mesh.material.dispose(); beams.splice(i, 1);
        } else {
          b.mesh.material.opacity = b.baseOp * (1 - t);
        }
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        const t = (now - r.bornAt) / r.dur;
        if (t >= 1) {
          scene.remove(r.mesh); r.mesh.material.dispose(); rings.splice(i, 1);
        } else {
          const sc = r.startR + (r.endR - r.startR) * t;
          r.mesh.scale.set(sc, sc, sc);
          if (r.speed) r.mesh.position.addScaledVector(r.dir, r.speed * dt);
          r.mesh.material.opacity = 0.9 * (1 - t);
        }
      }

      for (let i = spheres.length - 1; i >= 0; i--) {
        const s = spheres[i];
        const t = (now - s.bornAt) / s.dur;
        if (t >= 1) {
          scene.remove(s.mesh); s.mesh.material.dispose(); spheres.splice(i, 1);
        } else {
          const sc = s.startR + (s.endR - s.startR) * t;
          s.mesh.scale.set(sc, sc, sc);
          if (s.rise) s.mesh.position.y += s.rise * dt;
          s.mesh.material.opacity = 0.78 * (1 - t);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const t = (now - p.bornAt) / p.dur;
        if (t >= 1) {
          scene.remove(p.mesh); p.mesh.material.dispose(); particles.splice(i, 1);
        } else {
          p.vel.y -= p.gravity * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += dt * 7;
          p.mesh.rotation.y += dt * 5;
          p.mesh.material.opacity = 1 - t;
        }
      }
    },

    dispose() {
      beams.forEach((b) => { scene.remove(b.mesh); b.mesh.material.dispose(); });
      rings.forEach((r) => { scene.remove(r.mesh); r.mesh.material.dispose(); });
      spheres.forEach((s) => { scene.remove(s.mesh); s.mesh.material.dispose(); });
      particles.forEach((p) => { scene.remove(p.mesh); p.mesh.material.dispose(); });
      unitCylGeo.dispose(); unitRingGeo.dispose(); unitSphereGeo.dispose(); particleGeo.dispose();
    }
  };
}
