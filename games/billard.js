// =========================================================
// BILLARD 8-BALL V2 — VISÉE VERROUILLÉE & POCHES RÉALISTES
// Jusqu'à 4 joueurs (2 par équipe max) • Mâchoires réelles • Effets (Spin) • Bot IA
// =========================================================

const W = 900;
const H = 450;
const PAD = 44;
const CW = W + PAD * 2;
const CH = H + PAD * 2;
const R = 13.5;
const HEAD_LINE_X = 225;
const FOOT_SPOT_X = 665;
const FOOT_SPOT_Y = H / 2;
const MAX_POWER = 24.5;

// Poches encastrées dans les bandes :
// visR = ouverture noire visible | lipR = bord de l'ardoise | dropR = bascule réelle dans le trou
const POCKETS = [
  { x: -2,    y: -2,    visR: 23.5, lipR: 22.0, dropR: 18.0 },
  { x: W / 2, y: -9,    visR: 21.5, lipR: 20.5, dropR: 16.8 },
  { x: W + 2, y: -2,    visR: 23.5, lipR: 22.0, dropR: 18.0 },
  { x: -2,    y: H + 2, visR: 23.5, lipR: 22.0, dropR: 18.0 },
  { x: W / 2, y: H + 9, visR: 21.5, lipR: 20.5, dropR: 16.8 },
  { x: W + 2, y: H + 2, visR: 23.5, lipR: 22.0, dropR: 18.0 }
];

// Géométrie exacte des 6 bandes + 12 mâchoires biseautées (identique physique & dessin)
const CM = 33; // ouverture coin le long de la bande
const SM = 25; // demi-ouverture poche centrale
const CUSHION_SEGMENTS = [
  // 6 bandes principales
  [CM, 0, W / 2 - SM, 0],
  [W / 2 + SM, 0, W - CM, 0],
  [CM, H, W / 2 - SM, H],
  [W / 2 + SM, H, W - CM, H],
  [0, CM, 0, H - CM],
  [W, CM, W, H - CM],

  // 12 mâchoires inclinées menant aux poches
  [CM, 0, 14, -14],
  [0, CM, -14, 14],
  [W - CM, 0, W - 14, -14],
  [W, CM, W + 14, 14],
  [CM, H, 14, H + 14],
  [0, H - CM, -14, H - 14],
  [W - CM, H, W - 14, H + 14],
  [W, H - CM, W + 14, H - 14],
  [W / 2 - SM, 0, W / 2 - 19, -15],
  [W / 2 + SM, 0, W / 2 + 19, -15],
  [W / 2 - SM, H, W / 2 - 19, H + 15],
  [W / 2 + SM, H, W / 2 + 19, H + 15]
];

const FELT_THEMES = {
  green: { id: "green", name: "Vert Classique", c1: "#1c7c48", c2: "#125731", rail: "#0f4b2a", railEdge: "#27995c", wood1: "#6b3a19", wood2: "#3f200c" },
  blue:  { id: "blue",  name: "Bleu Tournoi",   c1: "#1d6fa5", c2: "#134970", rail: "#0d3958", railEdge: "#2e8bc7", wood1: "#334155", wood2: "#1e293b" },
  red:   { id: "red",   name: "Rouge Bar",      c1: "#99242d", c2: "#6b151c", rail: "#531016", railEdge: "#b9333e", wood1: "#5c2e14", wood2: "#361909" }
};

const BALL_COLORS = {
  0:  "#f8fafc",
  1:  "#facc15", 2: "#2563eb", 3: "#dc2626", 4: "#7c3aed",
  5:  "#f97316", 6: "#16a34a", 7: "#991b1b", 8: "#111827",
  9:  "#facc15", 10: "#2563eb", 11: "#dc2626", 12: "#7c3aed",
  13: "#f97316", 14: "#16a34a", 15: "#991b1b"
};

function ballGroup(num) {
  if (num >= 1 && num <= 7) return "solid";
  if (num >= 9 && num <= 15) return "stripe";
  if (num === 8) return "eight";
  return "cue";
}

function groupLabelFr(g) {
  if (g === "solid") return "Pleines (1–7)";
  if (g === "stripe") return "Rayées (9–15)";
  return "Table ouverte";
}

function buildInitialRack() {
  const balls = [{ id: 0, x: HEAD_LINE_X - 18, y: H / 2, vx: 0, vy: 0, pocketed: false }];
  const rackNums = [
    [1],
    [9, 2],
    [3, 8, 10],
    [11, 4, 12, 5],
    [6, 13, 7, 14, 15]
  ];
  const gap = 0.7;
  const dx = (2 * R + gap) * Math.sqrt(3) / 2;
  const dy = 2 * R + gap;

  rackNums.forEach((row, rIdx) => {
    row.forEach((num, cIdx) => {
      balls.push({
        id: num,
        x: Math.round((FOOT_SPOT_X + rIdx * dx) * 100) / 100,
        y: Math.round((FOOT_SPOT_Y + (cIdx - (row.length - 1) / 2) * dy) * 100) / 100,
        vx: 0,
        vy: 0,
        pocketed: false
      });
    });
  });
  return balls.sort((a, b) => a.id - b.id);
}

function cloneBalls(balls) {
  return (balls || []).map((b) => ({
    id: b.id,
    x: Number(b.x) || 0,
    y: Number(b.y) || 0,
    vx: Number(b.vx) || 0,
    vy: Number(b.vy) || 0,
    pocketed: Boolean(b.pocketed)
  }));
}

function isSpotClear(balls, x, y, ignoreId = 0, breakOnly = false) {
  const minX = R + 2;
  const maxX = breakOnly ? HEAD_LINE_X : (W - R - 2);
  if (x < minX || x > maxX || y < R + 2 || y > H - R - 2) return false;
  for (const b of balls) {
    if (b.id === ignoreId || b.pocketed) continue;
    if (Math.hypot(b.x - x, b.y - y) < R * 2 + 1.5) return false;
  }
  return true;
}

function findSafeSpot(balls, prefX, prefY, ignoreId = 0, breakOnly = false) {
  const maxX = breakOnly ? HEAD_LINE_X : (W - R - 4);
  const cx = Math.max(R + 4, Math.min(maxX, prefX));
  const cy = Math.max(R + 4, Math.min(H - R - 4, prefY));
  if (isSpotClear(balls, cx, cy, ignoreId, breakOnly)) return { x: cx, y: cy };

  for (let rad = 10; rad <= 360; rad += 10) {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const tx = cx + Math.cos(ang) * rad;
      const ty = cy + Math.sin(ang) * rad;
      if (isSpotClear(balls, tx, ty, ignoreId, breakOnly)) return { x: tx, y: ty };
    }
  }
  return { x: HEAD_LINE_X - 30, y: H / 2 };
}

function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-8) return { x: x1, y: y1 };
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
  return { x: x1 + t * vx, y: y1 + t * vy };
}

// =========================================================
// MOTEUR PHYSIQUE 2D DÉTERMINISTE (BANDES + MÂCHOIRES + BORD RÉEL)
// =========================================================
function stepPoolSubstep(balls, simState, fx = null, onBallDrop = null) {
  const SUB_DT = 0.25;
  const FRICTION = 0.9964;
  const LINEAR_DRAG = 0.0042;
  const RAIL_REST = 0.78;
  const BALL_REST = 0.96;

  let anyMoving = false;

  // 1. Intégration position + poches réalistes + collisions bandes/mâchoires
  for (const b of balls) {
    if (b.pocketed) continue;

    if (b.id === 0 && simState.cueFollowTicks > 0) {
      b.vx += simState.cueFollowAx;
      b.vy += simState.cueFollowAy;
      simState.cueFollowAx *= 0.92;
      simState.cueFollowAy *= 0.92;
      simState.cueFollowTicks--;
    }

    b.x += b.vx * SUB_DT;
    b.y += b.vy * SUB_DT;

    // Vérification chute dans les 6 poches (UNIQUEMENT si le centre passe vraiment le bord !)
    let dropped = false;
    for (let pi = 0; pi < POCKETS.length; pi++) {
      const pk = POCKETS[pi];
      const dist = Math.hypot(b.x - pk.x, b.y - pk.y);

      if (dist < pk.dropR) {
        const dropSnap = { id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, pkX: pk.x, pkY: pk.y };
        b.pocketed = true;
        b.vx = 0;
        b.vy = 0;
        b.x = pk.x;
        b.y = pk.y;
        simState.pocketedOrder.push(b.id);
        fx?.pocket(b.id === 0);
        onBallDrop?.(dropSnap);
        dropped = true;
        break;
      } else if (dist < pk.lipR) {
        // Légère gravité de bascule UNIQUEMENT quand le centre a déjà franchi la lèvre noire
        const ux = (pk.x - b.x) / Math.max(0.01, dist);
        const uy = (pk.y - b.y) / Math.max(0.01, dist);
        const frac = 1 - (dist - pk.dropR) / Math.max(0.1, pk.lipR - pk.dropR);
        const pull = 0.025 * frac;
        b.vx += ux * pull;
        b.vy += uy * pull;
      }
    }
    if (dropped) continue;

    // Collisions exactes contre les 6 bandes et les 12 mâchoires biseautées
    let maxRailImpact = 0;
    for (let si = 0; si < CUSHION_SEGMENTS.length; si++) {
      const seg = CUSHION_SEGMENTS[si];
      const cp = closestPointOnSegment(b.x, b.y, seg[0], seg[1], seg[2], seg[3]);
      const dx = b.x - cp.x;
      const dy = b.y - cp.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.0001 && dist < R) {
        const nx = dx / dist;
        const ny = dy / dist;
        b.x = cp.x + nx * R;
        b.y = cp.y + ny * R;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= (1 + RAIL_REST) * vn * nx;
          b.vy -= (1 + RAIL_REST) * vn * ny;
          // Effet latéral sur les bandes principales (segments 0..5)
          if (b.id === 0 && si < 6 && Math.abs(simState.spinX) > 0.05) {
            const tx = -ny;
            const ty = nx;
            const kick = simState.spinX * Math.min(3.4, Math.abs(vn) * 0.25);
            b.vx += tx * kick;
            b.vy += ty * kick;
            simState.spinX *= 0.45;
          }
          simState.railHit = true;
          maxRailImpact = Math.max(maxRailImpact, Math.abs(vn));
        }
      }
    }
    if (maxRailImpact > 0.6) fx?.rail(Math.min(1, maxRailImpact / 14));

    // Garde-fou externe si une bille file au fond d'une poche à très haute vitesse
    if (b.x < -14 || b.x > W + 14 || b.y < -14 || b.y > H + 14) {
      let nearest = POCKETS[0];
      let bestD = Infinity;
      for (const pk of POCKETS) {
        const d = Math.hypot(b.x - pk.x, b.y - pk.y);
        if (d < bestD) { bestD = d; nearest = pk; }
      }
      const dropSnap = { id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, pkX: nearest.x, pkY: nearest.y };
      b.pocketed = true;
      b.vx = 0;
      b.vy = 0;
      b.x = nearest.x;
      b.y = nearest.y;
      simState.pocketedOrder.push(b.id);
      fx?.pocket(b.id === 0);
      onBallDrop?.(dropSnap);
      continue;
    }

    // Frottement du tapis
    const spd = Math.hypot(b.vx, b.vy);
    if (spd > 0.045) {
      const nextSpd = Math.max(0, spd * FRICTION - LINEAR_DRAG);
      const ratio = nextSpd / spd;
      b.vx *= ratio;
      b.vy *= ratio;
      if (nextSpd > 0.045) anyMoving = true;
      else { b.vx = 0; b.vy = 0; }
    } else {
      b.vx = 0;
      b.vy = 0;
    }
  }

  // 2. Collisions élastiques bille-à-bille
  const minBallD = R * 2;
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (a.pocketed) continue;
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      if (b.pocketed) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.0001 && dist < minBallD) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minBallD - dist) * 0.505;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          const imp = -0.5 * (1 + BALL_REST) * vn;
          a.vx -= imp * nx;
          a.vy -= imp * ny;
          b.vx += imp * nx;
          b.vy += imp * ny;
          anyMoving = true;

          if ((a.id === 0 || b.id === 0) && simState.firstHitId === null) {
            const other = a.id === 0 ? b : a;
            simState.firstHitId = other.id;

            if (Math.abs(simState.spinY) > 0.06) {
              const shotMag = Math.min(18, simState.shotSpeed || 10);
              const dirX = simState.shotDirX || 0;
              const dirY = simState.shotDirY || 0;
              const force = simState.spinY * shotMag * 0.048;
              simState.cueFollowAx = dirX * force;
              simState.cueFollowAy = dirY * force;
              simState.cueFollowTicks = 24;
            }
          }

          const impactStr = Math.min(1, Math.abs(vn) / 14);
          if (impactStr > 0.04) fx?.clack(impactStr);
        }
      }
    }
  }

  return anyMoving;
}

function computeAimRay(balls, cueX, cueY, angle) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let bestT = 2000;
  let hitBall = null;

  if (dx > 0.0001) bestT = Math.min(bestT, (W - R - cueX) / dx);
  else if (dx < -0.0001) bestT = Math.min(bestT, (R - cueX) / dx);
  if (dy > 0.0001) bestT = Math.min(bestT, (H - R - cueY) / dy);
  else if (dy < -0.0001) bestT = Math.min(bestT, (R - cueY) / dy);

  const radSum = R * 2;
  const radSumSq = radSum * radSum;
  for (const b of balls) {
    if (b.id === 0 || b.pocketed) continue;
    const ocx = b.x - cueX;
    const ocy = b.y - cueY;
    const proj = ocx * dx + ocy * dy;
    if (proj <= 0) continue;
    const perpSq = ocx * ocx + ocy * ocy - proj * proj;
    if (perpSq >= radSumSq) continue;
    const thc = Math.sqrt(radSumSq - perpSq);
    const t = proj - thc;
    if (t > 0.5 && t < bestT) {
      bestT = t;
      hitBall = b;
    }
  }

  const gx = cueX + dx * bestT;
  const gy = cueY + dy * bestT;
  let targetDir = null;
  let cueDeflectDir = null;

  if (hitBall) {
    const nx = hitBall.x - gx;
    const ny = hitBall.y - gy;
    const nLen = Math.hypot(nx, ny) || 1;
    const ux = nx / nLen;
    const uy = ny / nLen;
    targetDir = { x: ux, y: uy };
    const dot = dx * ux + dy * uy;
    const tx = dx - dot * ux;
    const ty = dy - dot * uy;
    const tLen = Math.hypot(tx, ty);
    if (tLen > 0.08) cueDeflectDir = { x: tx / tLen, y: ty / tLen, strength: tLen };
  }

  return { gx, gy, hitBall, targetDir, cueDeflectDir };
}

// =========================================================
// IA BOT BILLARD
// =========================================================
function computeBotShot(balls, requiredGroup) {
  const cue = balls.find((b) => b.id === 0);
  if (!cue || cue.pocketed) return { angle: 0, power: 0.7, spinX: 0, spinY: 0 };

  const candidates = balls.filter((b) => {
    if (b.id === 0 || b.pocketed) return false;
    if (requiredGroup === "eight") return b.id === 8;
    if (requiredGroup === "solid") return b.id >= 1 && b.id <= 7;
    if (requiredGroup === "stripe") return b.id >= 9 && b.id <= 15;
    return b.id !== 8;
  });

  if (candidates.length === 0) return { angle: 0, power: 0.65, spinX: 0, spinY: 0 };

  const aliveCount = balls.filter((b) => b.id !== 0 && !b.pocketed).length;
  if (aliveCount === 15) {
    const apex = balls.find((b) => b.id === 1) || candidates[0];
    const ang = Math.atan2(apex.y - cue.y, apex.x - cue.x) + (Math.random() - 0.5) * 0.03;
    return { angle: ang, power: 0.94, spinX: 0, spinY: 0.25 };
  }

  const isPathClear = (x1, y1, x2, y2, ignoreIds) => {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return true;
    const ux = dx / len, uy = dy / len;
    for (const b of balls) {
      if (b.pocketed || ignoreIds.includes(b.id)) continue;
      const px = b.x - x1, py = b.y - y1;
      const t = px * ux + py * uy;
      if (t <= 0 || t >= len) continue;
      const d = Math.hypot(px - ux * t, py - uy * t);
      if (d < R * 2.04) return false;
    }
    return true;
  };

  let bestShot = null;
  let bestScore = -Infinity;

  for (const target of candidates) {
    for (const pk of POCKETS) {
      const toPkX = pk.x - target.x;
      const toPkY = pk.y - target.y;
      const dPk = Math.hypot(toPkX, toPkY);
      if (dPk < 1) continue;
      const ux = toPkX / dPk;
      const uy = toPkY / dPk;

      const gx = target.x - ux * (R * 2);
      const gy = target.y - uy * (R * 2);
      if (gx < R || gx > W - R || gy < R || gy > H - R) continue;

      const toGx = gx - cue.x;
      const toGy = gy - cue.y;
      const dCue = Math.hypot(toGx, toGy);
      if (dCue < 1) continue;

      const dot = (toGx / dCue) * ux + (toGy / dCue) * uy;
      if (dot < 0.30) continue;

      const clear1 = isPathClear(cue.x, cue.y, gx, gy, [0, target.id]);
      const clear2 = isPathClear(target.x, target.y, pk.x, pk.y, [0, target.id]);
      if (!clear1 || !clear2) continue;

      const score = dot * 120 - (dCue + dPk) * 0.11;
      if (score > bestScore) {
        bestScore = score;
        const pwr = Math.max(0.38, Math.min(0.86, 0.36 + (dCue + dPk) / 1280 + (1 - dot) * 0.22));
        bestShot = {
          angle: Math.atan2(toGy, toGx) + (Math.random() - 0.5) * 0.02,
          power: pwr,
          spinX: 0,
          spinY: 0
        };
      }
    }
  }

  if (bestShot) return bestShot;

  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  return {
    angle: Math.atan2(pick.y - cue.y, pick.x - cue.x) + (Math.random() - 0.5) * 0.06,
    power: 0.54,
    spinX: 0,
    spinY: 0
  };
}

// --- BRUITAGES WEB AUDIO ---
function createPoolAudio() {
  let ac = null;
  let lastClack = 0;
  let lastRail = 0;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const beep = (f1, f2, dur, type = "triangle", vol = 0.15, delay = 0) => {
    const a = ensure(); if (!a) return;
    const now = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), now + dur);
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  return {
    strike(pwr = 0.7) {
      beep(240 + pwr * 120, 95, 0.065, "triangle", 0.14 + pwr * 0.14);
    },
    clack(str = 0.6) {
      const t = performance.now();
      if (t - lastClack < 22) return;
      lastClack = t;
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const vol = Math.min(0.28, 0.04 + str * 0.24);
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(1650 + Math.random() * 280, now);
      o.frequency.exponentialRampToValueAtTime(520, now + 0.028);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      o.connect(g); g.connect(a.destination);
      o.start(now); o.stop(now + 0.036);
    },
    rail(str = 0.5) {
      const t = performance.now();
      if (t - lastRail < 35) return;
      lastRail = t;
      beep(155, 72, 0.06, "sine", Math.min(0.22, 0.05 + str * 0.16));
    },
    pocket(isScratch = false) {
      if (isScratch) {
        beep(220, 95, 0.18, "sawtooth", 0.18, 0);
        beep(160, 75, 0.22, "sawtooth", 0.16, 0.12);
      } else {
        beep(260, 115, 0.11, "triangle", 0.16, 0.04);
        beep(420, 220, 0.09, "triangle", 0.12, 0.11);
      }
    },
    foul: () => { beep(210, 130, 0.2, "sawtooth", 0.16, 0); },
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, f, 0.24, "triangle", 0.18, i * 0.09))
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createPoolAudio();

  let latestState = null;
  let allRecords = {};
  let publishedMatchId = null;

  let canvasEl = null;
  let c2d = null;
  let rafId = null;
  let botTimer = null;
  let staleShotTimer = null;

  // Visée & verrouillage strict d'axe
  let aimAngle = 0;
  let lockedAimAngle = 0;
  let hasMouseAimed = false;
  let aimPower = 0;
  let spinX = 0;
  let spinY = 0;
  let isDraggingShot = false;      // souris : axe verrouillé + recul droit
  let isTouchAiming = false;       // tactile : rotation douce de l'angle
  let dragAnchor = null;
  let isPowerSliderDragging = false;
  let isDraggingWhite = false;
  let whitePreview = null;
  let lastAimPushMs = 0;

  // Simulation locale d'un tir + animation visuelle des billes qui tombent dans les poches
  let simActive = false;
  let simShotId = null;
  let simBalls = null;
  let simMeta = null;
  let simShooterIsMeOrHost = false;
  let lastSeenShotId = null;
  let fallingVisuals = []; // { id, startX, startY, pkX, pkY, startT, dur }

  function miniBallPillHTML(num, pocketed = false) {
    const col = BALL_COLORS[num] || "#fff";
    const isStripe = num >= 9 && num <= 15;
    return `
      <span class="bl-mini-ball ${isStripe ? "stripe" : ""} ${pocketed ? "gone" : ""}" style="--bc:${col};" title="Bille ${num}">
        <i>${num}</i>
      </span>
    `;
  }

  function avatarHTML(p, size = 24) {
    if (!p) return "";
    if (p.isBot) {
      return `<span class="bl-av-bot" style="width:${size}px;height:${size}px;">🤖</span>`;
    }
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#38bdf8";
    if (!src) {
      return `<span class="bl-av-fb" style="width:${size}px;height:${size}px;border-color:${col};background:${col}44;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img class="bl-av-img" src="${src}" alt="" style="width:${size}px;height:${size}px;border-color:${col};" />`;
  }

  container.innerHTML = `
    <style>
      .bl-shell { position: relative; width: 100%; display: flex; flex-direction: column; gap: 10px; }
      .bl-shell:fullscreen { background: #070b14; padding: 10px 16px; height: 100vh; overflow-y: auto; }
      #bl-root { display: flex; flex-direction: column; gap: 11px; width: 100%; }

      .bl-card { display: flex; flex-direction: column; gap: 11px; }
      .bl-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .bl-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

      .bl-info-btn {
        width: 34px; height: 34px; border-radius: 50%; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 1rem; font-family: Georgia, serif;
        background: rgba(56, 189, 248, 0.16); border: 2px solid #38bdf8; color: #ffffff;
        cursor: pointer; transition: 0.14s;
      }
      .bl-info-btn:hover { background: #38bdf8; color: #090b14; transform: scale(1.06); }

      .bl-chip {
        padding: 6px 11px; border-radius: 9px; font-size: 0.8rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .bl-chip.active { border-color: #22c55e; background: rgba(34, 197, 94, 0.24); color: #ffffff; }

      .bl-av-img, .bl-av-fb, .bl-av-bot {
        border-radius: 50%; flex-shrink: 0; object-fit: cover;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 0.64rem; color: #ffffff;
        border: 2px solid #38bdf8; background: #090b14;
      }
      .bl-av-bot { font-size: 0.86rem; border-color: #a855f7; background: rgba(168, 85, 247, 0.25); }

      .bl-teams-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 12px; }
      .bl-team-box {
        background: rgba(10, 14, 26, 0.94); border: 2px solid var(--tc);
        border-radius: 14px; padding: 12px; display: flex; flex-direction: column; gap: 9px;
      }
      .bl-slots { display: flex; flex-direction: column; gap: 6px; }
      .bl-slot-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 7px 10px; border-radius: 10px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
        font-size: 0.84rem; font-weight: 800;
      }
      .bl-slot-row.empty { border-style: dashed; color: #64748b; }

      .bl-hud {
        display: grid; grid-template-columns: 1fr auto 1fr; gap: 10px; align-items: center;
      }
      @media (max-width: 720px) { .bl-hud { grid-template-columns: 1fr; } }

      .bl-hud-team {
        padding: 9px 12px; border-radius: 13px;
        background: rgba(10, 14, 26, 0.94); border: 2px solid rgba(255,255,255,0.12);
        border-left: 5px solid var(--tc);
        display: flex; flex-direction: column; gap: 6px; transition: 0.16s;
      }
      .bl-hud-team.cur {
        border-color: #facc15;
        background: linear-gradient(145deg, rgba(250, 204, 21, 0.16), rgba(10, 14, 26, 0.96));
        box-shadow: 0 0 22px rgba(250, 204, 21, 0.34);
      }
      .bl-hud-team.right { border-left: 2px solid rgba(255,255,255,0.12); border-right: 5px solid var(--tc); }
      .bl-hud-team.right.cur { border-left-color: #facc15; border-right-color: var(--tc); }

      .bl-balls-rack { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
      .bl-mini-ball {
        width: 22px; height: 22px; border-radius: 50%;
        background: radial-gradient(circle at 32% 28%, #ffffff 0%, var(--bc) 36%, #090b14 120%);
        border: 1.5px solid rgba(255,255,255,0.55);
        display: inline-flex; align-items: center; justify-content: center;
        box-shadow: 0 2px 5px rgba(0,0,0,0.5);
      }
      .bl-mini-ball.stripe {
        background: linear-gradient(180deg, #f8fafc 20%, var(--bc) 22%, var(--bc) 78%, #f8fafc 80%);
      }
      .bl-mini-ball i {
        width: 12px; height: 12px; border-radius: 50%; background: #ffffff;
        color: #0f172a; font-style: normal; font-size: 0.56rem; font-weight: 900;
        display: flex; align-items: center; justify-content: center; line-height: 1;
      }
      .bl-mini-ball.gone { opacity: 0.22; filter: grayscale(1); transform: scale(0.84); }

      .bl-vs-pill {
        text-align: center; padding: 6px 12px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid rgba(255,255,255,0.16);
        font-weight: 900; font-size: 0.8rem; color: #facc15;
      }

      .bl-stage-wrap {
        display: flex; align-items: stretch; justify-content: center; gap: 12px;
        width: 100%;
      }
      @media (max-width: 760px) { .bl-stage-wrap { flex-direction: column; align-items: center; } }

      .bl-canvas-box {
        position: relative; flex: 1; max-width: 960px; width: 100%;
        aspect-ratio: 988 / 538;
        border-radius: 16px; overflow: hidden;
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.72);
        touch-action: none; user-select: none; -webkit-user-select: none;
        background: #0a0f18;
      }
      .bl-canvas-box canvas {
        width: 100%; height: 100%; display: block; cursor: crosshair;
      }

      .bl-controls-side {
        width: 82px; flex-shrink: 0;
        display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 10px;
        padding: 10px 7px; border-radius: 14px;
        background: rgba(10, 14, 26, 0.94); border: 1.5px solid rgba(255,255,255,0.14);
        user-select: none; -webkit-user-select: none;
      }
      @media (max-width: 760px) {
        .bl-controls-side {
          width: 100%; flex-direction: row; justify-content: space-around; padding: 8px 12px;
        }
      }

      .bl-power-track {
        position: relative; width: 34px; height: 220px; border-radius: 99px;
        background: linear-gradient(180deg, #22c55e 0%, #eab308 50%, #ef4444 100%);
        border: 2px solid rgba(255,255,255,0.35);
        box-shadow: inset 0 0 12px rgba(0,0,0,0.65);
        cursor: ns-resize; touch-action: none; overflow: hidden;
      }
      .bl-power-track.disabled { opacity: 0.35; pointer-events: none; }
      .bl-power-mask {
        position: absolute; left: 0; right: 0; bottom: 0; top: 0;
        background: rgba(8, 12, 24, 0.76); pointer-events: none;
      }
      .bl-power-cue {
        position: absolute; left: 50%; top: 0; transform: translateX(-50%);
        width: 10px; height: 100%; border-radius: 5px;
        background: linear-gradient(180deg, #00d4ff 0%, #00d4ff 6%, #f8fafc 6%, #e7c598 42%, #7c3f14 100%);
        border: 1px solid #090b14; pointer-events: none;
        box-shadow: 0 2px 6px rgba(0,0,0,0.8);
      }
      @media (max-width: 760px) { .bl-power-track { height: 120px; } }

      .bl-spin-pad {
        position: relative; width: 58px; height: 58px; border-radius: 50%;
        background: radial-gradient(circle at 35% 30%, #ffffff 0%, #e2e8f0 70%, #94a3b8 100%);
        border: 2px solid #cbd5e1;
        box-shadow: 0 4px 12px rgba(0,0,0,0.6), inset 0 0 8px rgba(0,0,0,0.2);
        cursor: pointer; touch-action: none;
      }
      .bl-spin-pad::before, .bl-spin-pad::after {
        content: ""; position: absolute; background: rgba(15, 23, 42, 0.18); pointer-events: none;
      }
      .bl-spin-pad::before { left: 50%; top: 8px; bottom: 8px; width: 1px; }
      .bl-spin-pad::after { top: 50%; left: 8px; right: 8px; height: 1px; }
      .bl-spin-dot {
        position: absolute; left: 50%; top: 50%; width: 11px; height: 11px; border-radius: 50%;
        background: #dc2626; border: 1.5px solid #ffffff;
        box-shadow: 0 0 6px rgba(220, 38, 38, 0.9);
        transform: translate(-50%, -50%); pointer-events: none;
      }

      .bl-status-bar {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
        padding: 8px 13px; border-radius: 11px;
        background: rgba(8, 12, 24, 0.92); border: 1px solid rgba(255,255,255,0.12);
        font-size: 0.82rem; font-weight: 800; color: #e2e8f0;
      }

      .bl-hof {
        background: rgba(8, 11, 22, 0.88); border: 1px solid rgba(34, 197, 94, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;
      }
      .bl-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.84rem; padding: 5px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }

      .bl-modal-bg {
        position: fixed; inset: 0; z-index: 1260;
        background: rgba(4, 7, 16, 0.84); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .bl-shell:fullscreen .bl-modal-bg { position: absolute; }
      .bl-modal-bg.hidden { display: none; }
      .bl-modal-box {
        width: 100%; max-width: 620px; max-height: 88vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 11px;
      }
      .bl-rule-item {
        padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.04);
        border-left: 3.5px solid var(--rc, #22c55e); font-size: 0.84rem; color: #e2e8f0; line-height: 1.44;
      }
      .bl-rule-item strong { display: block; color: var(--rc, #22c55e); margin-bottom: 3px; font-size: 0.9rem; }
    </style>

    <div id="bl-shell" class="bl-shell">
      <div id="bl-root"></div>

      <!-- MODALE ℹ️ RÈGLES 8-BALL -->
      <div id="bl-rules-modal" class="bl-modal-bg hidden">
        <div class="card bl-modal-box">
          <div class="bl-topbar">
            <h3 style="margin:0;color:#22c55e;">ℹ️ Règles — Billard 8-Ball</h3>
            <button type="button" id="bl-rules-close" class="btn-ghost btn-mini">✕ Fermer</button>
          </div>

          <div class="bl-rule-item" style="--rc:#22c55e;">
            <strong>🎱 1. But du jeu & Familles (Pleines vs Rayées)</strong>
            • Après la casse, la table est <strong>ouverte</strong>.<br/>
            • Dès qu'une équipe empoche légalement une bille <strong>Pleine (1–7)</strong> ou <strong>Rayée (9–15)</strong>, cette famille lui est attribuée et l'autre va à l'équipe adverse.<br/>
            • Empoche tes <strong>7 billes</strong> puis rentre la <strong>bille noire n°8</strong> sans faute pour gagner !
          </div>

          <div class="bl-rule-item" style="--rc:#38bdf8;">
            <strong>🎯 2. Commandes (Verrouillage instantané)</strong>
            • <strong>À la souris :</strong> bouge pour viser. Dès que tu <strong>cliques gauche</strong>, l'axe est immédiatement <strong>🔒 verrouillé</strong> — tire droit en arrière pour charger la puissance, puis relâche ! <em>(Clic droit, Échap ou revenir à 0 % annule le tir.)</em><br/>
            • <strong>Sur tactile / précision :</strong> ajuste ton angle sur le tapis puis glisse la <strong>jauge FORCE</strong> à droite.<br/>
            • <strong>Effets (Spin) :</strong> déplace le point rouge sur la bille blanche à droite (haut = coulé, bas = rétro, côtés = effet bande).
          </div>

          <div class="bl-rule-item" style="--rc:#ef4444;">
            <strong>🚨 3. Fautes & Bille en main</strong>
            Il y a faute si tu empoches la <strong>bille blanche</strong>, si tu ne touches <strong>aucune bille</strong>, ou si tu touches d'abord une bille adverse (ou la 8 trop tôt). L'adversaire récupère alors <strong>Bille en main</strong>.<br/>
            • Empocher la <strong>8</strong> trop tôt ou faire faute sur la 8 = <strong>défaite immédiate</strong>.
          </div>

          <div class="bl-rule-item" style="--rc:#facc15;">
            <strong>👥 4. Mode Équipes (1v1, 2v1 ou 2v2 — max 4 joueurs)</strong>
            Chaque équipe accueille jusqu'à <strong>2 joueurs</strong>. En 2v2, tant que tu empoches tu continues ta série ; dès que la main repasse à ton équipe, c'est au tour de ton coéquipier !
          </div>
        </div>
      </div>
    </div>
  `;

  const shellEl = container.querySelector("#bl-shell");
  const root = container.querySelector("#bl-root");
  const rulesModal = container.querySelector("#bl-rules-modal");

  container.querySelector("#bl-rules-close").addEventListener("click", () => rulesModal.classList.add("hidden"));
  rulesModal.addEventListener("click", (e) => { if (e.target === rulesModal) rulesModal.classList.add("hidden"); });

  function toggleFullscreen() {
    if (!document.fullscreenElement) shellEl.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function getTeamMembers(st, teamKey) {
    const arr = Array.isArray(st?.teams?.[teamKey]?.members) ? st.teams[teamKey].members : [];
    return arr.filter(Boolean).slice(0, 2);
  }

  function findMyTeam(st) {
    if (!st?.teams) return null;
    if (getTeamMembers(st, "A").some((m) => m.id === ctx.myId)) return "A";
    if (getTeamMembers(st, "B").some((m) => m.id === ctx.myId)) return "B";
    return null;
  }

  function getActiveShooter(st) {
    if (!st || !st.teams) return null;
    const tk = st.turnTeam === "B" ? "B" : "A";
    const t = st.teams[tk];
    if (!t) return null;
    if (t.isBot) return { id: `blbot_${tk}`, name: tk === "A" ? "🤖 Bot Feu" : "🤖 Bot Glace", color: tk === "A" ? "#fb5607" : "#00d4ff", isBot: true };
    const mem = getTeamMembers(st, tk);
    if (mem.length === 0) return null;
    const idx = (st.memberCursor?.[tk] || 0) % mem.length;
    return mem[idx];
  }

  function canIShoot(st) {
    if (!st || st.phase !== "playing" || simActive || st.activeShot) return false;
    const shooter = getActiveShooter(st);
    if (!shooter || shooter.isBot) return false;
    if (shooter.id === ctx.myId) return true;
    const online = ctx.getPlayers();
    if (!online[shooter.id]) {
      const myTeam = findMyTeam(st);
      if (myTeam === st.turnTeam || ctx.isHost()) return true;
    }
    return false;
  }

  function requiredGroupForTeam(st, teamKey) {
    const grp = st.teamGroups?.[teamKey] || null;
    if (!grp) return null;
    const balls = st.balls || [];
    const remaining = balls.filter((b) => !b.pocketed && ballGroup(b.id) === grp).length;
    return remaining === 0 ? "eight" : grp;
  }

  async function ensureSetupState() {
    if (!ctx.isHost()) return;
    if (latestState && latestState.teams) return;
    const humans = Object.values(ctx.getPlayers()).slice(0, 4);
    const memA = [];
    const memB = [];
    humans.forEach((p, idx) => {
      const obj = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "" };
      if (idx % 2 === 0 && memA.length < 2) memA.push(obj);
      else if (memB.length < 2) memB.push(obj);
    });
    await ctx.setData("", {
      phase: "setup",
      felt: "green",
      teams: {
        A: { name: "Équipe 1", color: "#fb5607", isBot: false, members: memA },
        B: { name: "Équipe 2", color: "#00d4ff", isBot: memB.length === 0, members: memB }
      }
    });
  }

  async function joinTeamSlot(teamKey) {
    const st = latestState;
    if (!st || st.phase !== "setup") return;
    const otherKey = teamKey === "A" ? "B" : "A";
    let memTarget = getTeamMembers(st, teamKey).filter((m) => m.id !== ctx.myId);
    const memOther = getTeamMembers(st, otherKey).filter((m) => m.id !== ctx.myId);

    const alreadyHere = getTeamMembers(st, teamKey).some((m) => m.id === ctx.myId);
    if (!alreadyHere) {
      if (memTarget.length >= 2) {
        alert("Cette équipe est déjà complète (2 joueurs max par équipe) !");
        return;
      }
      memTarget.push({ id: ctx.myId, name: ctx.myPseudo, color: ctx.myColor, avatar: ctx.myAvatar || "" });
    }

    const patch = {
      [`teams/${teamKey}/members`]: memTarget,
      [`teams/${otherKey}/members`]: memOther
    };
    if (memTarget.length > 0 && st.teams?.[teamKey]?.isBot) {
      patch[`teams/${teamKey}/isBot`] = false;
    }
    await ctx.updateData("", patch);
  }

  async function startGame() {
    if (!ctx.isHost() || !latestState?.teams) return;
    const tA = latestState.teams.A || { members: [], isBot: false };
    const tB = latestState.teams.B || { members: [], isBot: false };
    const okA = (tA.members?.length || 0) > 0 || tA.isBot;
    const okB = (tB.members?.length || 0) > 0 || tB.isBot;
    if (!okA || !okB) {
      alert("Chaque équipe doit avoir au moins 1 joueur (ou active 🤖 Bot IA sur l'équipe vide) !");
      return;
    }

    const now = serverNow();
    publishedMatchId = null;
    lastSeenShotId = null;
    simActive = false;
    simShotId = null;
    simBalls = null;
    fallingVisuals = [];
    aimAngle = 0;
    lockedAimAngle = 0;
    hasMouseAimed = false;
    aimPower = 0;
    spinX = 0;
    spinY = 0;

    const firstTeam = Math.random() < 0.5 ? "A" : "B";
    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      felt: latestState.felt || "green",
      teams: latestState.teams,
      balls: buildInitialRack(),
      turnTeam: firstTeam,
      memberCursor: { A: 0, B: 0 },
      teamGroups: { A: null, B: null },
      isBreak: true,
      ballInHand: false,
      breakRestricted: false,
      activeShot: null,
      liveAim: { angle: 0, power: 0, spinX: 0, spinY: 0, ts: now },
      winnerTeam: null,
      winReason: "",
      lastLog: `🎱 Casse ! ${firstTeam === "A" ? "Équipe 1 (🟠)" : "Équipe 2 (🩵)"} ouvre la partie !`
    });
  }

  async function fireShot(angle, power, sx, sy, byBot = false) {
    const st = latestState;
    if (!st || st.phase !== "playing" || simActive || st.activeShot) return;
    if (!byBot && !canIShoot(st)) return;

    const pwr = Math.max(0.04, Math.min(1, Number(power) || 0));
    const speed = pwr * MAX_POWER;
    const shooter = getActiveShooter(st);
    const now = serverNow();
    const shotId = `sh_${now}_${Math.random().toString(36).slice(2, 6)}`;

    const shotPayload = {
      id: shotId,
      team: st.turnTeam,
      shooterId: shooter?.id || ctx.myId,
      shooterName: shooter?.name || ctx.myPseudo,
      angle: Math.round(angle * 10000) / 10000,
      power: Math.round(pwr * 1000) / 1000,
      vx: Math.round(Math.cos(angle) * speed * 1000) / 1000,
      vy: Math.round(Math.sin(angle) * speed * 1000) / 1000,
      spinX: Math.round((Number(sx) || 0) * 100) / 100,
      spinY: Math.round((Number(sy) || 0) * 100) / 100,
      ballsBefore: cloneBalls(st.balls),
      ts: now
    };

    aimPower = 0;
    isDraggingShot = false;
    isTouchAiming = false;
    isPowerSliderDragging = false;
    dragAnchor = null;
    syncPowerSliderUI();

    await ctx.updateData("", {
      activeShot: shotPayload,
      ballInHand: false,
      breakRestricted: false
    });
  }

  function startLocalSimulation(shot) {
    if (!shot || !shot.id || shot.id === lastSeenShotId) return;
    lastSeenShotId = shot.id;
    simShotId = shot.id;
    simActive = true;
    fallingVisuals = [];
    simBalls = cloneBalls(shot.ballsBefore || latestState?.balls || buildInitialRack());

    const cue = simBalls.find((b) => b.id === 0);
    if (cue) {
      cue.pocketed = false;
      cue.vx = shot.vx;
      cue.vy = shot.vy;
    }

    const spd = Math.hypot(shot.vx, shot.vy) || 1;
    simMeta = {
      shot,
      firstHitId: null,
      pocketedOrder: [],
      railHit: false,
      spinX: shot.spinX || 0,
      spinY: shot.spinY || 0,
      shotSpeed: spd,
      shotDirX: shot.vx / spd,
      shotDirY: shot.vy / spd,
      cueFollowAx: 0,
      cueFollowAy: 0,
      cueFollowTicks: 0,
      ticks: 0
    };

    simShooterIsMeOrHost = shot.shooterId === ctx.myId || (ctx.isHost() && (shot.shooterId?.startsWith("blbot_") || !ctx.getPlayers()[shot.shooterId]));
    fx.strike(shot.power || 0.7);
  }

  async function commitShotResolution() {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || !simMeta || !simBalls) return;
    if (st0.activeShot?.id !== simShotId) return;
    if (!simShooterIsMeOrHost && !ctx.isHost()) return;

    const myTeam = st0.turnTeam === "B" ? "B" : "A";
    const oppTeam = myTeam === "A" ? "B" : "A";
    const teamGroups = { ...(st0.teamGroups || { A: null, B: null }) };
    const reqBefore = requiredGroupForTeam(st0, myTeam);
    const pocketed = simMeta.pocketedOrder || [];
    const firstHit = simMeta.firstHitId;
    const isBreak = Boolean(st0.isBreak);

    const cueScratched = pocketed.includes(0);
    const eightPocketed = pocketed.includes(8);
    const solidsPocketed = pocketed.filter((id) => id >= 1 && id <= 7);
    const stripesPocketed = pocketed.filter((id) => id >= 9 && id <= 15);

    let foul = false;
    let foulReason = "";

    if (cueScratched) {
      foul = true;
      foulReason = "Bille blanche empochée !";
    } else if (firstHit === null) {
      foul = true;
      foulReason = "Aucune bille touchée !";
    } else if (!isBreak) {
      if (reqBefore === "eight" && firstHit !== 8) {
        foul = true;
        foulReason = "Il fallait toucher la bille noire 8 en premier !";
      } else if (reqBefore === "solid" && ballGroup(firstHit) !== "solid") {
        foul = true;
        foulReason = "Il fallait toucher une Pleine (1–7) en premier !";
      } else if (reqBefore === "stripe" && ballGroup(firstHit) !== "stripe") {
        foul = true;
        foulReason = "Il fallait toucher une Rayée (9–15) en premier !";
      } else if (reqBefore === null && firstHit === 8) {
        foul = true;
        foulReason = "Interdit de toucher la 8 en premier sur table ouverte !";
      }
    }

    const finalBalls = cloneBalls(simBalls);
    if (cueScratched) {
      const cue = finalBalls.find((b) => b.id === 0);
      if (cue) {
        const spot = findSafeSpot(finalBalls, HEAD_LINE_X - 40, H / 2, 0, false);
        cue.x = spot.x;
        cue.y = spot.y;
        cue.vx = 0;
        cue.vy = 0;
        cue.pocketed = false;
      }
    }

    if (eightPocketed) {
      if (isBreak && !foul) {
        const b8 = finalBalls.find((b) => b.id === 8);
        if (b8) {
          const spot8 = findSafeSpot(finalBalls, FOOT_SPOT_X, FOOT_SPOT_Y, 8, false);
          b8.x = spot8.x;
          b8.y = spot8.y;
          b8.vx = 0;
          b8.vy = 0;
          b8.pocketed = false;
        }
      } else {
        const wonOn8 = !foul && reqBefore === "eight";
        const winnerTeam = wonOn8 ? myTeam : oppTeam;
        const shooterName = simMeta.shot?.shooterName || "?";
        const winReason = wonOn8
          ? `🎱 ${shooterName} rentre la bille 8 proprement !`
          : (foul
              ? `💀 ${shooterName} rentre la 8 avec faute (${foulReason}) — victoire adverse !`
              : `💀 ${shooterName} rentre la bille 8 trop tôt — victoire adverse !`);

        await ctx.updateData("", {
          balls: finalBalls,
          activeShot: null,
          phase: "ended",
          winnerTeam,
          winReason,
          isBreak: false,
          ballInHand: false,
          lastLog: winReason
        });
        return;
      }
    }

    let assignedMsg = "";
    if (!isBreak && !foul && !teamGroups.A && !teamGroups.B) {
      const firstColorId = pocketed.find((id) => id !== 0 && id !== 8);
      if (firstColorId) {
        const g = ballGroup(firstColorId);
        teamGroups[myTeam] = g;
        teamGroups[oppTeam] = g === "solid" ? "stripe" : "solid";
        assignedMsg = ` (${myTeam === "A" ? "Éq. 1" : "Éq. 2"} = ${groupLabelFr(g)} !)`;
      }
    }

    let ownPocketed = false;
    if (!foul) {
      if (isBreak || !teamGroups[myTeam]) {
        ownPocketed = solidsPocketed.length > 0 || stripesPocketed.length > 0;
      } else if (teamGroups[myTeam] === "solid") {
        ownPocketed = solidsPocketed.length > 0;
      } else if (teamGroups[myTeam] === "stripe") {
        ownPocketed = stripesPocketed.length > 0;
      }
    }

    const shooterName = simMeta.shot?.shooterName || "?";
    const nextCursor = { ...(st0.memberCursor || { A: 0, B: 0 }) };
    let nextTeam = myTeam;
    let nextBallInHand = false;
    let logText = "";

    if (foul) {
      nextTeam = oppTeam;
      nextBallInHand = true;
      nextCursor[myTeam] = (nextCursor[myTeam] || 0) + 1;
      logText = `🚨 FAUTE de ${shooterName} (${foulReason}) — Bille en main pour ${oppTeam === "A" ? "Équipe 1" : "Équipe 2"} !`;
      fx.foul();
    } else if (ownPocketed) {
      nextTeam = myTeam;
      const cnt = solidsPocketed.length + stripesPocketed.length;
      logText = `🔥 ${shooterName} empoche ${cnt} bille${cnt > 1 ? "s" : ""}${assignedMsg} et garde la main !`;
    } else {
      nextTeam = oppTeam;
      nextCursor[myTeam] = (nextCursor[myTeam] || 0) + 1;
      logText = `🎱 ${shooterName} passe la main à ${oppTeam === "A" ? "Équipe 1" : "Équipe 2"}.`;
    }

    await ctx.updateData("", {
      balls: finalBalls,
      activeShot: null,
      turnTeam: nextTeam,
      memberCursor: nextCursor,
      teamGroups,
      isBreak: false,
      ballInHand: nextBallInHand,
      breakRestricted: false,
      lastLog: logText
    });
  }

  function scheduleBotIfNeeded(st) {
    clearTimeout(botTimer);
    if (!ctx.isHost() || !st || st.phase !== "playing" || simActive || st.activeShot) return;
    const shooter = getActiveShooter(st);
    if (!shooter || !shooter.isBot) return;

    botTimer = setTimeout(async () => {
      const s = latestState;
      if (!s || s.phase !== "playing" || simActive || s.activeShot) return;
      const curS = getActiveShooter(s);
      if (!curS || !curS.isBot) return;

      const balls = cloneBalls(s.balls || buildInitialRack());
      if (s.ballInHand) {
        const spot = findSafeSpot(balls, HEAD_LINE_X + 60, H / 2 + (Math.random() - 0.5) * 140, 0, false);
        const cue = balls.find((b) => b.id === 0);
        if (cue) { cue.x = spot.x; cue.y = spot.y; cue.pocketed = false; }
        await ctx.updateData("", { balls, ballInHand: false });
        return;
      }

      const req = requiredGroupForTeam(s, s.turnTeam);
      const plan = computeBotShot(balls, req);
      fireShot(plan.angle, plan.power, plan.spinX, plan.spinY, true);
    }, 880);
  }

  function publishWinScore(st) {
    if (!ctx.isHost() || !st?.matchId || !st.winnerTeam || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const memA = getTeamMembers(st, "A");
    const memB = getTeamMembers(st, "B");
    const allHumans = [...memA, ...memB];
    if (allHumans.length === 0) return;

    const winMems = st.winnerTeam === "A" ? memA : memB;
    const winIds = new Set(winMems.map((m) => m.id));
    const winTitle = winMems.length > 0 ? winMems.map((m) => m.name).join(" & ") : (st.winnerTeam === "A" ? "Équipe 1" : "Équipe 2");

    ctx.publishScore?.(st.matchId, allHumans.map((h) => ({
      name: h.name,
      color: h.color,
      pts: winIds.has(h.id) ? 1 : 0,
      wins: winIds.has(h.id) ? 1 : 0,
      games: 1
    })), {
      title: `🎱 ${winTitle}`,
      scoreLabel: "Victoire 8-Ball",
      detail: st.winReason || "",
      sortValue: serverNow()
    });

    if (ctx.saveRecord) {
      winMems.forEach((w) => {
        const key = w.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 22) || w.id;
        const prev = allRecords[key] || { wins: 0 };
        const nextWins = (prev.wins || 0) + 1;
        ctx.saveRecord("billard", key, {
          name: w.name,
          color: w.color,
          wins: nextWins,
          scoreLabel: `${nextWins} victoire${nextWins > 1 ? "s" : ""}`,
          sortValue: nextWins,
          ts: serverNow()
        });
      });
    }
  }

  // =========================================================
  // RENDU CANVAS 60 FPS (BANDES BISEAUTÉES, CHUTE DANS POCHES, VISÉE VERROUILLÉE)
  // =========================================================
  function drawBall(g, b, scale = 1, alpha = 1, darken = 0) {
    if (b.pocketed && scale === 1) return;
    const x = PAD + b.x;
    const y = PAD + b.y;
    const rad = R * scale;
    const col = BALL_COLORS[b.id] || "#ffffff";
    const isStripe = b.id >= 9 && b.id <= 15;

    g.save();
    g.globalAlpha = alpha;

    if (scale > 0.85) {
      g.fillStyle = "rgba(0, 0, 0, 0.36)";
      g.beginPath();
      g.ellipse(x + 2.5, y + 3.5, rad * 0.96, rad * 0.88, 0, 0, Math.PI * 2);
      g.fill();
    }

    g.save();
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.clip();

    if (isStripe) {
      g.fillStyle = "#f8fafc";
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      g.fillStyle = col;
      g.fillRect(x - rad, y - rad * 0.56, rad * 2, rad * 1.12);
    } else {
      g.fillStyle = col;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    if (b.id > 0) {
      g.fillStyle = "#fffdf8";
      g.beginPath();
      g.arc(x, y, rad * 0.48, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#0f172a";
      g.font = `900 ${Math.max(6, Math.round(9.5 * scale))}px sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(b.id), x, y + 0.5);
    } else {
      g.fillStyle = "rgba(220, 38, 38, 0.72)";
      g.beginPath();
      g.arc(x + spinX * rad * 0.45, y - spinY * rad * 0.45, 2.2 * scale, 0, Math.PI * 2);
      g.fill();
    }

    const shade = g.createRadialGradient(x - rad * 0.36, y - rad * 0.38, rad * 0.1, x, y, rad * 1.08);
    shade.addColorStop(0, "rgba(255, 255, 255, 0.52)");
    shade.addColorStop(0.28, "rgba(255, 255, 255, 0.08)");
    shade.addColorStop(0.75, "rgba(0, 0, 0, 0.14)");
    shade.addColorStop(1, "rgba(0, 0, 0, 0.48)");
    g.fillStyle = shade;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    if (darken > 0) {
      g.fillStyle = `rgba(0, 0, 0, ${Math.min(0.85, darken)})`;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.restore();

    g.strokeStyle = "rgba(0, 0, 0, 0.35)";
    g.lineWidth = 0.9;
    g.beginPath();
    g.arc(x, y, Math.max(1, rad - 0.3), 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  function drawCushionPolygons(g, theme) {
    // 6 bandes trapézoïdales alignées au pixel près sur CUSHION_SEGMENTS !
    const rails = [
      // Haut gauche & haut droite
      [[PAD + 14, PAD - 14], [PAD + W / 2 - 19, PAD - 15], [PAD + W / 2 - SM, PAD], [PAD + CM, PAD]],
      [[PAD + W / 2 + 19, PAD - 15], [PAD + W - 14, PAD - 14], [PAD + W - CM, PAD], [PAD + W / 2 + SM, PAD]],
      // Bas gauche & bas droite
      [[PAD + CM, PAD + H], [PAD + W / 2 - SM, PAD + H], [PAD + W / 2 - 19, PAD + H + 15], [PAD + 14, PAD + H + 14]],
      [[PAD + W / 2 + SM, PAD + H], [PAD + W - CM, PAD + H], [PAD + W - 14, PAD + H + 14], [PAD + W / 2 + 19, PAD + H + 15]],
      // Gauche & droite
      [[PAD - 14, PAD + 14], [PAD, PAD + CM], [PAD, PAD + H - CM], [PAD - 14, PAD + H - 14]],
      [[PAD + W, PAD + CM], [PAD + W + 14, PAD + 14], [PAD + W + 14, PAD + H - 14], [PAD + W, PAD + H - CM]]
    ];

    rails.forEach((pts) => {
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath();
      g.fillStyle = theme.rail;
      g.fill();
      g.strokeStyle = theme.railEdge;
      g.lineWidth = 1.4;
      g.stroke();
    });
  }

  function drawPoolFrame() {
    if (!c2d || !latestState || latestState.phase === "setup") return;
    const g = c2d;
    const st = latestState;
    const theme = FELT_THEMES[st.felt] || FELT_THEMES.green;
    const nowPerf = performance.now();

    if (simActive && simBalls) {
      let moving = false;
      for (let s = 0; s < 4; s++) {
        if (stepPoolSubstep(simBalls, simMeta, fx, (drop) => {
          fallingVisuals.push({
            id: drop.id,
            startX: drop.x,
            startY: drop.y,
            pkX: drop.pkX,
            pkY: drop.pkY,
            startT: nowPerf,
            dur: 220
          });
        })) moving = true;
      }
      simMeta.ticks++;
      if (!moving || simMeta.ticks > 900) {
        simActive = false;
        commitShotResolution();
      }
    }

    const balls = simActive && simBalls ? simBalls : (st.balls || []);

    // 1. Cadre bois
    g.clearRect(0, 0, CW, CH);
    const woodGrad = g.createLinearGradient(0, 0, CW, CH);
    woodGrad.addColorStop(0, theme.wood1);
    woodGrad.addColorStop(0.5, theme.wood2);
    woodGrad.addColorStop(1, theme.wood1);
    g.fillStyle = woodGrad;
    g.beginPath();
    g.roundRect(0, 0, CW, CH, 22);
    g.fill();

    // Bordure sombre sous les bandes
    g.fillStyle = "#080c12";
    g.beginPath();
    g.roundRect(PAD - 15, PAD - 15, W + 30, H + 30, 14);
    g.fill();

    // 2. Tapis feutre étendu jusqu'aux entrées de poches
    const feltGrad = g.createRadialGradient(PAD + W / 2, PAD + H / 2, 40, PAD + W / 2, PAD + H / 2, W * 0.65);
    feltGrad.addColorStop(0, theme.c1);
    feltGrad.addColorStop(1, theme.c2);
    g.fillStyle = feltGrad;
    g.fillRect(PAD - 12, PAD - 12, W + 24, H + 24);

    // 3. Les 6 poches noires réalistes (dessinées AVANT les bandes biseautées)
    POCKETS.forEach((pk) => {
      const px = PAD + pk.x;
      const py = PAD + pk.y;

      // Collerette laiton côté cadre bois
      g.fillStyle = "#a16207";
      g.beginPath();
      g.arc(px, py, pk.visR + 3, 0, Math.PI * 2);
      g.fill();

      // Gouffre noir du trou (rayon exact = visR)
      const pkGrad = g.createRadialGradient(px, py, 3, px, py, pk.visR);
      pkGrad.addColorStop(0, "#000000");
      pkGrad.addColorStop(0.84, "#05070c");
      pkGrad.addColorStop(1, "#1e293b");
      g.fillStyle = pkGrad;
      g.beginPath();
      g.arc(px, py, pk.visR, 0, Math.PI * 2);
      g.fill();
    });

    // 4. Les 6 bandes biseautées (mâchoires exactes)
    drawCushionPolygons(g, theme);

    // Ligne de casse + demi-cercle D + mouches
    g.strokeStyle = "rgba(255, 255, 255, 0.22)";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(PAD + HEAD_LINE_X, PAD + 2);
    g.lineTo(PAD + HEAD_LINE_X, PAD + H - 2);
    g.stroke();

    g.beginPath();
    g.arc(PAD + HEAD_LINE_X, PAD + H / 2, 68, Math.PI * 0.5, Math.PI * 1.5);
    g.stroke();

    g.fillStyle = "rgba(255, 255, 255, 0.35)";
    g.beginPath();
    g.arc(PAD + FOOT_SPOT_X, PAD + FOOT_SPOT_Y, 4, 0, Math.PI * 2);
    g.arc(PAD + HEAD_LINE_X, PAD + H / 2, 3.5, 0, Math.PI * 2);
    g.fill();

    // Diamants dorés sur le cadre bois
    g.fillStyle = "#e5c28d";
    [W * 0.125, W * 0.25, W * 0.375, W * 0.625, W * 0.75, W * 0.875].forEach((dx) => {
      [PAD / 2 - 4, CH - PAD / 2 + 4].forEach((dy) => {
        g.beginPath(); g.arc(PAD + dx, dy, 3.2, 0, Math.PI * 2); g.fill();
      });
    });
    [H * 0.25, H * 0.5, H * 0.75].forEach((dy) => {
      [PAD / 2 - 4, CW - PAD / 2 + 4].forEach((dx) => {
        g.beginPath(); g.arc(dx, PAD + dy, 3.2, 0, Math.PI * 2); g.fill();
      });
    });

    // 5. Animation des billes qui tombent dans le fond noir de la poche
    for (let i = fallingVisuals.length - 1; i >= 0; i--) {
      const fv = fallingVisuals[i];
      const u = (nowPerf - fv.startT) / fv.dur;
      if (u >= 1) {
        fallingVisuals.splice(i, 1);
        continue;
      }
      const ease = u * u;
      const fxPos = fv.startX + (fv.pkX - fv.startX) * ease;
      const fyPos = fv.startY + (fv.pkY - fv.startY) * ease;
      drawBall(g, { id: fv.id, x: fxPos, y: fyPos, pocketed: false }, 1 - ease * 0.42, 1 - ease * 0.85, ease * 0.75);
    }

    // 6. Zone Bille en main
    const iCanShoot = canIShoot(st);
    if (st.phase === "playing" && st.ballInHand && !simActive) {
      g.save();
      g.fillStyle = "rgba(34, 197, 94, 0.12)";
      g.strokeStyle = "rgba(74, 222, 128, 0.65)";
      g.lineWidth = 2;
      g.setLineDash([8, 6]);
      g.fillRect(PAD + 4, PAD + 4, W - 8, H - 8);
      g.strokeRect(PAD + 4, PAD + 4, W - 8, H - 8);
      g.restore();
    }

    // 7. Dessin des billes en jeu
    for (const b of balls) {
      if (b.id === 0 && isDraggingWhite && whitePreview) continue;
      drawBall(g, b);
    }

    if (isDraggingWhite && whitePreview) {
      drawBall(g, { id: 0, x: whitePreview.x, y: whitePreview.y, pocketed: false });
      g.strokeStyle = whitePreview.valid ? "#4ade80" : "#ef4444";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(PAD + whitePreview.x, PAD + whitePreview.y, R + 5, 0, Math.PI * 2);
      g.stroke();
    }

    // 8. Ligne de visée & Queue de billard
    const cue = balls.find((b) => b.id === 0);
    if (st.phase === "playing" && !simActive && !st.activeShot && !st.ballInHand && cue && !cue.pocketed) {
      const axisLocked = iCanShoot && (isDraggingShot || isPowerSliderDragging);
      const dispAngle = iCanShoot ? (isDraggingShot ? lockedAimAngle : aimAngle) : (st.liveAim?.angle ?? 0);
      const dispPower = iCanShoot ? aimPower : (st.liveAim?.power ?? 0);
      const shooter = getActiveShooter(st);

      const ray = computeAimRay(balls, cue.x, cue.y, dispAngle);
      const reqGrp = requiredGroupForTeam(st, st.turnTeam);
      const hitWrongBall = Boolean(
        ray.hitBall && !st.isBreak && (
          (reqGrp === "solid" && ballGroup(ray.hitBall.id) !== "solid") ||
          (reqGrp === "stripe" && ballGroup(ray.hitBall.id) !== "stripe") ||
          (reqGrp === "eight" && ray.hitBall.id !== 8) ||
          (reqGrp === null && ray.hitBall.id === 8)
        )
      );

      g.save();
      g.strokeStyle = hitWrongBall
        ? "rgba(239, 68, 68, 0.85)"
        : (axisLocked ? "rgba(254, 240, 138, 0.92)" : "rgba(255, 255, 255, 0.76)");
      g.lineWidth = axisLocked ? 2.4 : 1.9;
      g.setLineDash(axisLocked ? [] : [6, 6]);
      g.beginPath();
      g.moveTo(PAD + cue.x, PAD + cue.y);
      g.lineTo(PAD + ray.gx, PAD + ray.gy);
      g.stroke();

      g.setLineDash([]);
      g.strokeStyle = hitWrongBall ? "#ef4444" : (axisLocked ? "#facc15" : "#fef08a");
      g.lineWidth = axisLocked ? 2.4 : 1.9;
      g.beginPath();
      g.arc(PAD + ray.gx, PAD + ray.gy, R, 0, Math.PI * 2);
      g.stroke();

      if (ray.hitBall && ray.targetDir) {
        const lineLen = hitWrongBall ? 45 : 112;
        g.strokeStyle = hitWrongBall ? "rgba(239, 68, 68, 0.85)" : "#4ade80";
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(PAD + ray.hitBall.x, PAD + ray.hitBall.y);
        g.lineTo(PAD + ray.hitBall.x + ray.targetDir.x * lineLen, PAD + ray.hitBall.y + ray.targetDir.y * lineLen);
        g.stroke();

        if (ray.cueDeflectDir) {
          const dLen = 42 * ray.cueDeflectDir.strength;
          g.strokeStyle = "rgba(255, 255, 255, 0.45)";
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(PAD + ray.gx, PAD + ray.gy);
          g.lineTo(PAD + ray.gx + ray.cueDeflectDir.x * dLen, PAD + ray.gy + ray.cueDeflectDir.y * dLen);
          g.stroke();
        }
      }
      g.restore();

      // Queue de billard
      const pullback = 16 + dispPower * 96;
      const cueLen = 285;
      g.save();
      g.translate(PAD + cue.x, PAD + cue.y);
      g.rotate(dispAngle + Math.PI);

      g.strokeStyle = "rgba(0, 0, 0, 0.4)";
      g.lineWidth = 9;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(pullback, 6);
      g.lineTo(pullback + cueLen, 6);
      g.stroke();

      const qGrad = g.createLinearGradient(pullback, 0, pullback + cueLen, 0);
      qGrad.addColorStop(0, "#00d4ff");
      qGrad.addColorStop(0.025, "#f8fafc");
      qGrad.addColorStop(0.055, "#f3d5a5");
      qGrad.addColorStop(0.55, "#d49b62");
      qGrad.addColorStop(0.56, shooter?.color || "#fb5607");
      qGrad.addColorStop(0.95, "#2b1608");
      qGrad.addColorStop(1, "#0f172a");

      g.beginPath();
      g.moveTo(pullback, -3.1);
      g.lineTo(pullback + cueLen, -6.2);
      g.lineTo(pullback + cueLen, 6.2);
      g.lineTo(pullback, 3.1);
      g.closePath();
      g.fillStyle = qGrad;
      g.fill();
      g.strokeStyle = "rgba(0, 0, 0, 0.45)";
      g.lineWidth = 1;
      g.stroke();
      g.restore();

      // Arc de puissance autour de la blanche pendant la charge
      if (dispPower > 0.02) {
        const pCol = dispPower < 0.45 ? "#22c55e" : (dispPower < 0.78 ? "#eab308" : "#ef4444");
        g.save();
        g.strokeStyle = pCol;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(PAD + cue.x, PAD + cue.y, R + 9, -Math.PI / 2, -Math.PI / 2 + dispPower * Math.PI * 2);
        g.stroke();
        g.restore();
      }
    }
  }

  function startRenderLoop() {
    cancelAnimationFrame(rafId);
    const loop = () => {
      drawPoolFrame();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  // --- INTERACTIONS CANVAS : VERROUILLAGE IMMÉDIAT DE L'AXE AU CLIC ---
  function getTableCoords(e) {
    if (!canvasEl) return { x: 0, y: 0 };
    const rect = canvasEl.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * CW;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * CH;
    return { x: cx - PAD, y: cy - PAD };
  }

  function pushLiveAim(force = false) {
    const st = latestState;
    if (!st || !canIShoot(st)) return;
    const now = performance.now();
    if (!force && now - lastAimPushMs < 95) return;
    lastAimPushMs = now;
    const ang = isDraggingShot ? lockedAimAngle : aimAngle;
    ctx.updateData("", {
      liveAim: {
        angle: Math.round(ang * 1000) / 1000,
        power: Math.round(aimPower * 100) / 100,
        spinX: Math.round(spinX * 100) / 100,
        spinY: Math.round(spinY * 100) / 100,
        ts: serverNow()
      }
    });
  }

  function syncPowerSliderUI() {
    const mask = root.querySelector("#bl-pwr-mask");
    const cueEl = root.querySelector("#bl-pwr-cue");
    const pctEl = root.querySelector("#bl-pwr-pct");
    const lockTag = root.querySelector("#bl-lock-tag");
    const pct = Math.round(aimPower * 100);
    if (mask) mask.style.top = `${pct}%`;
    if (cueEl) cueEl.style.top = `${pct * 0.72}%`;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (lockTag) lockTag.style.display = (isDraggingShot || isPowerSliderDragging) ? "inline-flex" : "none";
  }

  function cancelArmedShot() {
    if (!isDraggingShot && !isPowerSliderDragging) return;
    isDraggingShot = false;
    isPowerSliderDragging = false;
    dragAnchor = null;
    aimPower = 0;
    syncPowerSliderUI();
    pushLiveAim(true);
  }

  const onKeyDown = (e) => {
    if (e.key === "Escape") cancelArmedShot();
  };
  window.addEventListener("keydown", onKeyDown);

  function wireCanvasEvents() {
    canvasEl = root.querySelector("#bl-canvas");
    if (!canvasEl) return;
    c2d = canvasEl.getContext("2d");

    canvasEl.addEventListener("contextmenu", (e) => {
      if (isDraggingShot) {
        e.preventDefault();
        cancelArmedShot();
      }
    });

    canvasEl.addEventListener("pointerdown", (e) => {
      const st = latestState;
      if (!canIShoot(st)) return;

      // Clic droit pendant qu'on charge -> annule proprement le tir !
      if (e.button === 2) {
        e.preventDefault();
        cancelArmedShot();
        return;
      }
      if (e.pointerType === "mouse" && e.button !== 0) return;

      e.preventDefault();
      try { canvasEl.setPointerCapture(e.pointerId); } catch {}
      const pt = getTableCoords(e);
      const balls = st.balls || [];
      const cue = balls.find((b) => b.id === 0);
      if (!cue) return;

      if (st.ballInHand) {
        isDraggingWhite = true;
        const valid = isSpotClear(balls, pt.x, pt.y, 0, Boolean(st.breakRestricted));
        whitePreview = { x: pt.x, y: pt.y, valid };
        return;
      }

      if (e.pointerType === "mouse") {
        // VERROUILLAGE INSTANTANÉ : garde l'angle exact déjà visé au survol, ZÉRO décalage !
        if (!hasMouseAimed) {
          aimAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
          hasMouseAimed = true;
        }
        lockedAimAngle = aimAngle;
        isDraggingShot = true;
        dragAnchor = { x: pt.x, y: pt.y };
        aimPower = 0;
        syncPowerSliderUI();
        pushLiveAim(true);
      } else {
        // Sur tactile : glisser sur le tapis règle l'angle proprement (et la jauge FORCE tire)
        isTouchAiming = true;
        aimAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
        pushLiveAim(true);
      }
    });

    canvasEl.addEventListener("pointermove", (e) => {
      const st = latestState;
      if (!canIShoot(st)) return;
      const pt = getTableCoords(e);
      const balls = st.balls || [];
      const cue = balls.find((b) => b.id === 0);
      if (!cue) return;

      if (isDraggingWhite) {
        const clampedX = Math.max(R + 2, Math.min(st.breakRestricted ? HEAD_LINE_X : W - R - 2, pt.x));
        const clampedY = Math.max(R + 2, Math.min(H - R - 2, pt.y));
        const valid = isSpotClear(balls, clampedX, clampedY, 0, Boolean(st.breakRestricted));
        whitePreview = { x: clampedX, y: clampedY, valid };
        return;
      }

      if (isDraggingShot && dragAnchor) {
        // Axe 100 % VERROUILLÉ : le mouvement ne change JAMAIS l'angle, uniquement le recul de la queue !
        const dx = pt.x - dragAnchor.x;
        const dy = pt.y - dragAnchor.y;
        const pullBack = -(dx * Math.cos(lockedAimAngle) + dy * Math.sin(lockedAimAngle));
        aimPower = Math.max(0, Math.min(1, pullBack / 165));
        syncPowerSliderUI();
        pushLiveAim(false);
        return;
      }

      if (isTouchAiming) {
        aimAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
        pushLiveAim(false);
        return;
      }

      // Survol souris libre -> oriente la queue en continu
      if (e.pointerType === "mouse" && !isPowerSliderDragging && !st.ballInHand) {
        aimAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
        hasMouseAimed = true;
        pushLiveAim(false);
      }
    });

    const finishPointer = async (e) => {
      try { canvasEl.releasePointerCapture(e.pointerId); } catch {}
      const st = latestState;

      if (isDraggingWhite) {
        isDraggingWhite = false;
        const wp = whitePreview;
        whitePreview = null;
        if (wp && st && canIShoot(st)) {
          const nextBalls = cloneBalls(st.balls);
          const cue = nextBalls.find((b) => b.id === 0);
          const spot = wp.valid ? wp : findSafeSpot(nextBalls, wp.x, wp.y, 0, Boolean(st.breakRestricted));
          if (cue) { cue.x = spot.x; cue.y = spot.y; cue.pocketed = false; }
          await ctx.updateData("", { balls: nextBalls, ballInHand: false });
        }
        return;
      }

      if (isTouchAiming) {
        isTouchAiming = false;
        pushLiveAim(true);
        return;
      }

      if (isDraggingShot) {
        const pwr = aimPower;
        const ang = lockedAimAngle;
        isDraggingShot = false;
        dragAnchor = null;
        if (pwr >= 0.04) {
          fireShot(ang, pwr, spinX, spinY, false);
        } else {
          aimPower = 0;
          syncPowerSliderUI();
          pushLiveAim(true);
        }
      }
    };

    canvasEl.addEventListener("pointerup", finishPointer);
    canvasEl.addEventListener("pointercancel", finishPointer);

    // Jauge verticale FORCE à droite
    const pwrTrack = root.querySelector("#bl-power-track");
    if (pwrTrack) {
      const updateFromSlider = (e) => {
        const r = pwrTrack.getBoundingClientRect();
        aimPower = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
        syncPowerSliderUI();
        pushLiveAim(false);
      };
      pwrTrack.addEventListener("pointerdown", (e) => {
        if (!canIShoot(latestState) || latestState?.ballInHand) return;
        e.preventDefault();
        try { pwrTrack.setPointerCapture(e.pointerId); } catch {}
        isPowerSliderDragging = true;
        lockedAimAngle = aimAngle;
        updateFromSlider(e);
      });
      pwrTrack.addEventListener("pointermove", (e) => {
        if (!isPowerSliderDragging) return;
        updateFromSlider(e);
      });
      const releaseSlider = (e) => {
        if (!isPowerSliderDragging) return;
        isPowerSliderDragging = false;
        try { pwrTrack.releasePointerCapture(e.pointerId); } catch {}
        const pwr = aimPower;
        if (pwr >= 0.04) fireShot(lockedAimAngle, pwr, spinX, spinY, false);
        else { aimPower = 0; syncPowerSliderUI(); }
      };
      pwrTrack.addEventListener("pointerup", releaseSlider);
      pwrTrack.addEventListener("pointercancel", releaseSlider);
    }

    // Widget d'effet (Spin)
    const spinPad = root.querySelector("#bl-spin-pad");
    const spinDot = root.querySelector("#bl-spin-dot");
    if (spinPad && spinDot) {
      let draggingSpin = false;
      const setSpin = (e) => {
        const r = spinPad.getBoundingClientRect();
        let nx = ((e.clientX - r.left) / r.width) * 2 - 1;
        let ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
        const len = Math.hypot(nx, ny);
        if (len > 0.82) { nx = (nx / len) * 0.82; ny = (ny / len) * 0.82; }
        spinX = nx;
        spinY = ny;
        spinDot.style.left = `${50 + nx * 42}%`;
        spinDot.style.top = `${50 - ny * 42}%`;
        pushLiveAim(false);
      };
      spinPad.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        try { spinPad.setPointerCapture(e.pointerId); } catch {}
        draggingSpin = true;
        setSpin(e);
      });
      spinPad.addEventListener("pointermove", (e) => { if (draggingSpin) setSpin(e); });
      const stopSpin = (e) => {
        draggingSpin = false;
        try { spinPad.releasePointerCapture(e.pointerId); } catch {}
      };
      spinPad.addEventListener("pointerup", stopSpin);
      spinPad.addEventListener("pointercancel", stopSpin);
      spinPad.addEventListener("dblclick", () => {
        spinX = 0; spinY = 0;
        spinDot.style.left = "50%"; spinDot.style.top = "50%";
      });
    }
  }

  // =========================================================
  // RENDU DOM (LOBBY & INTERFACE AUTOUR DU CANVAS)
  // =========================================================
  let renderedPhase = null;

  function renderUI() {
    const st = latestState;
    const isHost = ctx.isHost();

    if (!st || !st.phase || st.phase === "setup") {
      renderedPhase = "setup";
      cancelAnimationFrame(rafId);
      rafId = null;
      clearTimeout(botTimer);
      clearTimeout(staleShotTimer);
      simActive = false;
      fallingVisuals = [];

      const teams = st?.teams || {
        A: { name: "Équipe 1", color: "#fb5607", isBot: false, members: [] },
        B: { name: "Équipe 2", color: "#00d4ff", isBot: true, members: [] }
      };
      const felt = st?.felt || "green";
      const myTeam = findMyTeam(st);
      const memA = getTeamMembers(st, "A");
      const memB = getTeamMembers(st, "B");
      const canStart = (memA.length > 0 || teams.A?.isBot) && (memB.length > 0 || teams.B?.isBot);
      const hof = Object.values(allRecords || {}).filter((r) => r && r.wins > 0).sort((a, b) => (b.wins || 0) - (a.wins || 0));

      const renderTeamBox = (tk, title, col, mems, isBot) => {
        const amHere = myTeam === tk;
        const full = mems.length >= 2;
        return `
          <div class="bl-team-box" style="--tc:${col};">
            <div class="bl-topbar">
              <strong style="color:${col};font-size:1rem;">${title} (${mems.length}/2)</strong>
              ${isBot ? `<span class="role-badge" style="font-size:0.7rem;">🤖 BOT IA</span>` : ""}
            </div>
            <div class="bl-slots">
              ${[0, 1].map((slotIdx) => {
                const m = mems[slotIdx];
                if (m) {
                  return `
                    <div class="bl-slot-row">
                      <span class="bl-row" style="gap:7px;">${avatarHTML(m, 24)} <span style="color:${m.color};">${ctx.esc(m.name)}</span></span>
                      ${m.id === ctx.myId ? `<small style="color:#4ade80;">(toi)</small>` : ""}
                    </div>
                  `;
                }
                return `<div class="bl-slot-row empty">${slotIdx === 0 && isBot ? "🤖 Pilotée par le Bot IA" : `Place #${slotIdx + 1} libre`}</div>`;
              }).join("")}
            </div>
            <div class="bl-row">
              <button type="button" class="bl-chip ${amHere ? "active" : ""}" data-join-team="${tk}" ${!amHere && full ? "disabled" : ""}>
                ${amHere ? "✓ Quitter l'équipe" : (full ? "Équipe complète (2/2)" : "+ Rejoindre")}
              </button>
              ${isHost && mems.length === 0 ? `
                <button type="button" class="bl-chip ${isBot ? "active" : ""}" data-bot-team="${tk}">
                  🤖 Bot ${isBot ? "ON" : "OFF"}
                </button>
              ` : ""}
            </div>
          </div>
        `;
      };

      root.innerHTML = `
        <div class="card bl-card">
          <div class="bl-topbar">
            <div>
              <strong style="color:#22c55e;font-size:1.15rem;">🎱 BILLARD 8-BALL — 1v1 À 2v2</strong>
              <div style="font-size:0.78rem;color:#94a3b8;">Jusqu'à 4 joueurs (2 par équipe max) • Axe verrouillé au clic & poches réalistes !</div>
            </div>
            <div class="bl-row">
              <button type="button" id="bl-fs-btn" class="btn-ghost btn-mini">⛶ Plein écran</button>
              <button type="button" id="bl-btn-rules" class="bl-info-btn" title="Règles exactes">i</button>
            </div>
          </div>

          <div class="bl-teams-grid">
            ${renderTeamBox("A", "🟠 Équipe 1", "#fb5607", memA, Boolean(teams.A?.isBot))}
            ${renderTeamBox("B", "🩵 Équipe 2", "#00d4ff", memB, Boolean(teams.B?.isBot))}
          </div>

          ${isHost ? `
            <div class="bl-row" style="justify-content:space-between;padding:10px 12px;border-radius:12px;background:rgba(8,12,24,0.9);border:1px solid rgba(255,255,255,0.12);">
              <div class="bl-row">
                <strong style="font-size:0.8rem;color:#ffb703;">🎨 Tapis :</strong>
                ${Object.values(FELT_THEMES).map((f) => `
                  <button type="button" class="bl-chip ${felt === f.id ? "active" : ""}" data-felt="${f.id}">${f.name}</button>
                `).join("")}
              </div>
              <small style="color:#94a3b8;">${memA.length + memB.length} joueur${memA.length + memB.length > 1 ? "s" : ""} inscrit${memA.length + memB.length > 1 ? "s" : ""}</small>
            </div>

            <button type="button" id="bl-start" class="btn-primary" style="background:linear-gradient(135deg,#16a34a,#0284c7);padding:12px;font-size:0.96rem;" ${canStart ? "" : "disabled"}>
              🎱 LANCER LA PARTIE DE 8-BALL
            </button>
          ` : `<p class="hint" style="text-align:center;">Choisis ton équipe (max 2 joueurs par équipe) ! En attente de l'hôte (👑)...</p>`}

          <div class="bl-hof">
            <strong style="color:#22c55e;font-size:0.9rem;">🏆 Rois du Billard 8-Ball (All-Time)</strong>
            ${hof.length > 0 ? hof.slice(0, 8).map((r, i) => `
              <div class="bl-hof-row">
                <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong></span>
                <strong style="color:#facc15;">${r.wins} victoire${r.wins > 1 ? "s" : ""}</strong>
              </div>
            `).join("") : `<div style="font-size:0.8rem;color:#94a3b8;">Aucune victoire enregistrée — à toi de casser le triangle !</div>`}
          </div>
        </div>
      `;

      root.querySelector("#bl-fs-btn")?.addEventListener("click", toggleFullscreen);
      root.querySelector("#bl-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
      root.querySelectorAll("[data-join-team]").forEach((b) => b.addEventListener("click", () => joinTeamSlot(b.dataset.joinTeam)));
      if (isHost) {
        root.querySelectorAll("[data-bot-team]").forEach((b) => b.addEventListener("click", () => {
          const tk = b.dataset.botTeam;
          const cur = Boolean(latestState?.teams?.[tk]?.isBot);
          ctx.updateData("", { [`teams/${tk}/isBot`]: !cur });
        }));
        root.querySelectorAll("[data-felt]").forEach((b) => b.addEventListener("click", () => {
          ctx.updateData("", { felt: b.dataset.felt });
        }));
        root.querySelector("#bl-start")?.addEventListener("click", startGame);
      }
      return;
    }

    const isEnded = st.phase === "ended";
    if (isEnded) publishWinScore(st);

    if (renderedPhase !== "table") {
      renderedPhase = "table";
      root.innerHTML = `
        <div class="card bl-card" style="padding:11px 13px;">
          <div class="bl-topbar">
            <div class="bl-row">
              <strong style="color:#22c55e;font-size:1.05rem;">🎱 Billard 8-Ball</strong>
              <span id="bl-spec-badge" class="role-badge" style="color:#7dd3fc;display:none;">👀 SPECTATEUR</span>
              <span id="bl-lock-tag" class="role-badge" style="color:#fef08a;border-color:#facc15;background:rgba(250,204,21,0.18);display:none;">🔒 AXE VERROUILLÉ</span>
            </div>
            <div class="bl-row">
              <button type="button" id="bl-fs-btn" class="btn-ghost btn-mini">⛶ Plein écran</button>
              <button type="button" id="bl-btn-rules" class="bl-info-btn" title="Règles exactes">i</button>
              ${isHost ? `<button type="button" id="bl-top-setup" class="btn-ghost btn-mini">⚙️ Lobby</button>` : ""}
            </div>
          </div>

          <div id="bl-win-box" style="display:none;"></div>
          <div id="bl-hud" class="bl-hud"></div>

          <div class="bl-stage-wrap">
            <div class="bl-canvas-box">
              <canvas id="bl-canvas" width="${CW}" height="${CH}"></canvas>
            </div>

            <div class="bl-controls-side">
              <div style="text-align:center;">
                <div style="font-size:0.66rem;font-weight:900;color:#94a3b8;margin-bottom:4px;">EFFET</div>
                <div id="bl-spin-pad" class="bl-spin-pad" title="Glisse le point rouge pour mettre de l'effet (double-clic = centrer)">
                  <div id="bl-spin-dot" class="bl-spin-dot"></div>
                </div>
              </div>

              <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
                <div style="font-size:0.66rem;font-weight:900;color:#94a3b8;">FORCE</div>
                <div id="bl-power-track" class="bl-power-track" title="Tire vers le bas et relâche pour frapper">
                  <div id="bl-pwr-mask" class="bl-power-mask"></div>
                  <div id="bl-pwr-cue" class="bl-power-cue"></div>
                </div>
                <div id="bl-pwr-pct" style="font-size:0.72rem;font-weight:900;color:#facc15;font-family:ui-monospace,monospace;">0%</div>
              </div>
            </div>
          </div>

          <div id="bl-status-bar" class="bl-status-bar"></div>
        </div>
      `;

      root.querySelector("#bl-fs-btn")?.addEventListener("click", toggleFullscreen);
      root.querySelector("#bl-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
      root.querySelector("#bl-top-setup")?.addEventListener("click", () => {
        if (confirm("Retourner au lobby Billard ?")) ctx.updateData("", { phase: "setup" });
      });

      wireCanvasEvents();
      startRenderLoop();
    }

    const specEl = root.querySelector("#bl-spec-badge");
    if (specEl) specEl.style.display = findMyTeam(st) ? "none" : "";

    const fsBtn = root.querySelector("#bl-fs-btn");
    if (fsBtn) fsBtn.textContent = document.fullscreenElement === shellEl ? "⛶ Quitter plein écran" : "⛶ Plein écran";

    const balls = st.balls || [];
    const byId = new Map(balls.map((b) => [b.id, b]));
    const shooter = getActiveShooter(st);
    const iCanShoot = canIShoot(st);

    const pwrTrack = root.querySelector("#bl-power-track");
    if (pwrTrack) pwrTrack.classList.toggle("disabled", !iCanShoot || Boolean(st.ballInHand));

    const renderTeamHud = (tk, col, sideCls) => {
      const t = st.teams?.[tk] || {};
      const mems = getTeamMembers(st, tk);
      const grp = st.teamGroups?.[tk] || null;
      const isCur = !isEnded && st.turnTeam === tk;
      const ids = grp === "solid" ? [1, 2, 3, 4, 5, 6, 7] : (grp === "stripe" ? [9, 10, 11, 12, 13, 14, 15] : []);
      const allCleared = ids.length > 0 && ids.every((id) => byId.get(id)?.pocketed);

      return `
        <div class="bl-hud-team ${sideCls} ${isCur ? "cur" : ""}" style="--tc:${col};">
          <div class="bl-topbar">
            <div class="bl-row" style="gap:6px;">
              <strong style="color:${col};font-size:0.86rem;">${tk === "A" ? "🟠 Équipe 1" : "🩵 Équipe 2"}</strong>
              ${t.isBot ? `<span style="font-size:0.75rem;">🤖 Bot</span>` : mems.map((m) => `
                <span style="display:inline-flex;align-items:center;gap:4px;font-size:0.75rem;font-weight:800;${isCur && shooter?.id === m.id ? "color:#fef08a;text-decoration:underline;" : "color:#cbd5e1;"}">
                  ${avatarHTML(m, 20)} ${ctx.esc(m.name)}
                </span>
              `).join("")}
            </div>
            <small style="color:${isCur ? "#facc15" : "#94a3b8"};font-weight:900;">${allCleared ? "🎱 SUR LA 8 !" : groupLabelFr(grp)}</small>
          </div>
          <div class="bl-balls-rack">
            ${ids.length > 0
              ? ids.map((id) => miniBallPillHTML(id, Boolean(byId.get(id)?.pocketed))).join("") + (allCleared ? miniBallPillHTML(8, Boolean(byId.get(8)?.pocketed)) : "")
              : `<small style="font-size:0.72rem;color:#94a3b8;">En attente du 1ᵉʳ empochage...</small>`}
          </div>
        </div>
      `;
    };

    const hudEl = root.querySelector("#bl-hud");
    if (hudEl) {
      hudEl.innerHTML = `
        ${renderTeamHud("A", "#fb5607", "")}
        <div class="bl-vs-pill">
          <div style="font-size:1.1rem;">🎱</div>
          <div>${isEnded ? "FIN" : (st.isBreak ? "CASSE" : "VS")}</div>
        </div>
        ${renderTeamHud("B", "#00d4ff", "right")}
      `;
    }

    const statusBar = root.querySelector("#bl-status-bar");
    if (statusBar) {
      const tip = isEnded
        ? "Partie terminée !"
        : (st.activeShot || simActive
            ? "🎱 Billes en mouvement..."
            : (iCanShoot
                ? (st.ballInHand
                    ? "✋ BILLE EN MAIN : glisse la blanche où tu veux sur le tapis !"
                    : "🎯 Vise au survol, clique pour verrouiller l'axe et tire droit en arrière (clic droit / Échap = annuler)")
                : `⏳ Tour de ${shooter?.name || "..."}`));
      statusBar.innerHTML = `
        <span>${ctx.esc(st.lastLog || "")}</span>
        <span style="color:${iCanShoot ? "#facc15" : "#94a3b8"};">${ctx.esc(tip)}</span>
      `;
    }

    const winBox = root.querySelector("#bl-win-box");
    if (winBox) {
      if (isEnded) {
        const wCol = st.winnerTeam === "A" ? "#fb5607" : "#00d4ff";
        const wMems = getTeamMembers(st, st.winnerTeam);
        const wNames = wMems.length > 0 ? wMems.map((m) => m.name).join(" & ") : (st.winnerTeam === "A" ? "Équipe 1" : "Équipe 2");
        winBox.style.display = "block";
        winBox.innerHTML = `
          <div class="card" style="text-align:center;border:2px solid ${wCol};background:rgba(10,16,30,0.96);gap:8px;padding:14px;">
            <div style="font-size:2.2rem;">🏆</div>
            <h2 style="margin:0;color:${wCol};">VICTOIRE DE ${ctx.esc(wNames.toUpperCase())} !</h2>
            <div style="color:#e2e8f0;font-weight:700;font-size:0.88rem;">${ctx.esc(st.winReason || "")}</div>
            ${isHost ? `
              <div class="bl-row" style="justify-content:center;margin-top:4px;">
                <button type="button" id="bl-replay" class="btn-primary">🔄 REVANCHE</button>
                <button type="button" id="bl-end-setup" class="btn-ghost">⚙️ Changer équipes</button>
              </div>
            ` : `<small style="color:#94a3b8;">En attente de l'hôte (👑) pour relancer...</small>`}
          </div>
        `;
        winBox.querySelector("#bl-replay")?.addEventListener("click", startGame);
        winBox.querySelector("#bl-end-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
      } else {
        winBox.style.display = "none";
      }
    }

    clearTimeout(staleShotTimer);
    if (st.activeShot && st.activeShot.id && st.activeShot.id !== lastSeenShotId) {
      startLocalSimulation(st.activeShot);
    }
    if (isHost && st.activeShot && !simActive) {
      staleShotTimer = setTimeout(() => {
        if (latestState?.activeShot?.id === st.activeShot.id && !simActive) {
          ctx.updateData("", { activeShot: null });
        }
      }, 12000);
    }

    scheduleBotIfNeeded(st);
  }

  const onFsChange = () => renderUI();
  document.addEventListener("fullscreenchange", onFsChange);
  const unsubPlayers = ctx.onPlayersChange?.(() => renderUI());

  if (ctx.listenRecords) {
    ctx.listenRecords("billard", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderUI();
    });
  }

  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.teams) {
      ensureSetupState();
    }
    if (!data || !data.phase || data.phase === "setup") {
      publishedMatchId = null;
      lastSeenShotId = null;
      simActive = false;
      fallingVisuals = [];
    }
    renderUI();
  });

  activeCleanup = () => {
    cancelAnimationFrame(rafId);
    clearTimeout(botTimer);
    clearTimeout(staleShotTimer);
    window.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("fullscreenchange", onFsChange);
    if (document.fullscreenElement === shellEl) { try { document.exitFullscreen(); } catch {} }
    if (typeof unsubPlayers === "function") unsubPlayers();
  };

  renderUI();
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
