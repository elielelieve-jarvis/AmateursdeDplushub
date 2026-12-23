import { PLAYER_RADIUS, PLAYER_HEIGHT, STEP_HEIGHT, GRAVITY } from "./config.js";

function segmentIntersectsBox2D(x1, z1, x2, z2, minX, maxX, minZ, maxZ) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (x1 < minX || x1 > maxX) return null;
  } else {
    let tx1 = (minX - x1) / dx;
    let tx2 = (maxX - x1) / dx;
    if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
    tMin = Math.max(tMin, tx1);
    tMax = Math.min(tMax, tx2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-6) {
    if (z1 < minZ || z1 > maxZ) return null;
  } else {
    let tz1 = (minZ - z1) / dz;
    let tz2 = (maxZ - z1) / dz;
    if (tz1 > tz2) { const tmp = tz1; tz1 = tz2; tz2 = tmp; }
    tMin = Math.max(tMin, tz1);
    tMax = Math.min(tMax, tz2);
    if (tMin > tMax) return null;
  }

  if (tMax < 0.015 || tMin > 0.985) return null;
  return (tMin + tMax) * 0.5;
}

export function createPhysicsNav(G) {
  function overlapsPlayerXZ(px, pz, py, box) {
    const h = G.isCrouching ? 1.25 : PLAYER_HEIGHT;
    if (!box.active) return false;
    if (py + h <= box.minY + 0.05) return false;
    if (py >= box.maxY - 0.02) return false;
    return (
      px + PLAYER_RADIUS > box.minX && px - PLAYER_RADIUS < box.maxX &&
      pz + PLAYER_RADIUS > box.minZ && pz - PLAYER_RADIUS < box.maxZ
    );
  }

  function findActiveLadder() {
    if (G.myStatus !== "alive") return null;
    for (const lad of G.ladders) {
      const dist = Math.hypot(G.pos.x - lad.x, G.pos.z - lad.z);
      if (dist <= 1.2 && G.pos.y >= lad.minY - 0.45 && G.pos.y <= lad.maxY + 0.2) return lad;
    }
    return null;
  }

  function movePlayer(dx, dz, dt, fwdInput, nowPerf) {
    const { pos, keys, colliders, mapBounds, getTerrainY, fallbackSpawn } = G;

    const lad = findActiveLadder();
    if (lad && (fwdInput !== 0 || keys.Space)) {
      const climbDir = (fwdInput > 0 || keys.Space) ? 1 : -1;
      if (climbDir > 0 || pos.y > lad.minY + 0.15) {
        G.vy = 0; G.onGround = false;
        pos.y += climbDir * 5.5 * dt;
        pos.x += (lad.x + lad.faceX * 0.58 - pos.x) * Math.min(1, dt * 10);
        pos.z += (lad.z + lad.faceZ * 0.58 - pos.z) * Math.min(1, dt * 10);
        if (pos.y >= lad.maxY - 0.08 && climbDir > 0) {
          pos.x = lad.topX; pos.y = lad.maxY + 0.04; pos.z = lad.topZ;
          G.onGround = true; G.lastOnGroundAt = nowPerf;
        } else if (pos.y <= lad.minY) {
          pos.y = lad.minY;
          G.onGround = true; G.lastOnGroundAt = nowPerf;
        }
        return true;
      }
    }

    const wasOnGround = G.onGround;
    let nx = pos.x + dx;
    let stepUpY = pos.y;
    const gAfterX = getTerrainY(nx, pos.z);
    if (wasOnGround && gAfterX > stepUpY && gAfterX - stepUpY <= STEP_HEIGHT) stepUpY = gAfterX;

    for (const b of colliders) {
      if (overlapsPlayerXZ(nx, pos.z, stepUpY, b)) {
        if (b.maxY - stepUpY <= STEP_HEIGHT && (wasOnGround || b.isStep)) stepUpY = Math.max(stepUpY, b.maxY);
        else { nx = pos.x; break; }
      }
    }
    pos.x = Math.max(mapBounds.minX, Math.min(mapBounds.maxX, nx));

    let nz = pos.z + dz;
    const gAfterZ = getTerrainY(pos.x, nz);
    if (wasOnGround && gAfterZ > stepUpY && gAfterZ - stepUpY <= STEP_HEIGHT) stepUpY = gAfterZ;

    for (const b of colliders) {
      if (overlapsPlayerXZ(pos.x, nz, stepUpY, b)) {
        if (b.maxY - stepUpY <= STEP_HEIGHT && (wasOnGround || b.isStep)) stepUpY = Math.max(stepUpY, b.maxY);
        else { nz = pos.z; break; }
      }
    }
    pos.z = Math.max(mapBounds.minZ, Math.min(mapBounds.maxZ, nz));
    pos.y = stepUpY;

    const prevY = pos.y;
    const curH = G.isCrouching ? 1.25 : PLAYER_HEIGHT;
    const terrainY = getTerrainY(pos.x, pos.z);

    G.vy = Math.max(-28, G.vy - GRAVITY * dt);
    let ny = pos.y + G.vy * dt;
    G.onGround = false;

    let supportY = terrainY;
    for (const b of colliders) {
      if (!b.active) continue;
      const inXZ = pos.x + PLAYER_RADIUS > b.minX && pos.x - PLAYER_RADIUS < b.maxX &&
                   pos.z + PLAYER_RADIUS > b.minZ && pos.z - PLAYER_RADIUS < b.maxZ;
      if (!inXZ) continue;

      if (G.vy <= 0 && prevY >= b.maxY - 0.32 && ny <= b.maxY) {
        supportY = Math.max(supportY, b.maxY);
      } else if (G.vy > 0 && prevY + curH <= b.minY + 0.16 && ny + curH >= b.minY) {
        ny = b.minY - curH; G.vy = 0;
      }
    }

    if (ny <= supportY) {
      ny = supportY; G.vy = 0; G.onGround = true;
    } else if (wasOnGround && G.vy <= 0 && !keys.Space && (prevY - supportY) > 0 && (prevY - supportY) <= 0.42) {
      ny = supportY; G.vy = 0; G.onGround = true;
    }

    pos.y = ny;

    if (pos.y < terrainY - 4.5 || Number.isNaN(pos.x) || Number.isNaN(pos.z)) {
      pos.set(fallbackSpawn.x, getTerrainY(fallbackSpawn.x, fallbackSpawn.z) + 0.2, fallbackSpawn.z);
      G.vy = 0;
    }

    if (G.onGround) G.lastOnGroundAt = nowPerf;
    return false;
  }

  function distToBoxXZ(px, pz, col) {
    const cx = Math.max(col.minX, Math.min(col.maxX, px));
    const cz = Math.max(col.minZ, Math.min(col.maxZ, pz));
    return Math.hypot(px - cx, pz - cz);
  }

  function getOpenZones(unlockedDoors) {
    const open = new Set(["start"]);
    for (const [did, obj] of G.doorObjects.entries()) {
      if (unlockedDoors[did] && obj.def?.zone) open.add(obj.def.zone);
    }
    return open;
  }

  function pointHitsWallXZ(tx, tz, y, r = 0.40) {
    for (const b of G.colliders) {
      if (!b.active || b.playerOnly || b.isStep) continue;
      if (y >= b.maxY - 0.15 || y + 1.65 <= b.minY + 0.15) continue;
      if (tx + r > b.minX && tx - r < b.maxX && tz + r > b.minZ && tz - r < b.maxZ) return true;
    }
    return false;
  }

  // Intersection exacte 2D segment vs AABB : détecte même les murs très fins (0.18m..0.45m)
  function segmentHitsWallXZ(x1, z1, x2, z2, y, r = 0.30, yEnd = null) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    if (dist < 0.25) return false;
    const y2 = typeof yEnd === "number" ? yEnd : y;

    for (const b of G.colliders) {
      if (!b.active || b.playerOnly || b.isStep) continue;
      const t = segmentIntersectsBox2D(x1, z1, x2, z2, b.minX - r, b.maxX + r, b.minZ - r, b.maxZ + r);
      if (t === null) continue;
      const sx = x1 + (x2 - x1) * t;
      const sz = z1 + (z2 - z1) * t;
      const interpY = y + (y2 - y) * t;
      const sy = Math.max(interpY, G.getTerrainY(sx, sz));
      if (sy >= b.maxY - 0.15 || sy + 1.65 <= b.minY + 0.15) continue;
      return true;
    }
    return false;
  }

  function findNearestNavNode(x, y, z, openZones) {
    let best = null, bestScore = Infinity;
    for (const n of G.navNodes) {
      if (openZones && n.zone && !openZones.has(n.zone)) continue;
      const hDist = Math.hypot(n.x - x, n.z - z);
      const vDist = Math.abs(n.y - y);
      const blocked = (vDist < 1.8 && segmentHitsWallXZ(x, z, n.x, n.z, y, 0.30, n.y)) ? 45.0 : 0;
      const score = hDist + vDist * 5.8 + blocked;
      if (score < bestScore) { bestScore = score; best = n; }
    }
    return best || G.navNodes[0];
  }

  function getNextPathNode(startId, goalId, unlockedDoors) {
    if (startId === goalId) return G.navNodeById.get(goalId);
    const queue = [startId];
    const parent = new Map([[startId, null]]);
    while (queue.length > 0) {
      const curId = queue.shift();
      if (curId === goalId) break;
      const node = G.navNodeById.get(curId);
      if (!node) continue;
      for (const nbId of node.links) {
        if (parent.has(nbId)) continue;
        const reqDoor = node.edgeDoors?.[nbId];
        if (reqDoor && !unlockedDoors[reqDoor]) continue;
        parent.set(nbId, curId);
        queue.push(nbId);
      }
    }
    if (!parent.has(goalId)) return null;
    let step = goalId;
    while (parent.get(step) && parent.get(step) !== startId) step = parent.get(step);
    return G.navNodeById.get(step);
  }

  return {
    overlapsPlayerXZ,
    findActiveLadder,
    movePlayer,
    distToBoxXZ,
    getOpenZones,
    pointHitsWallXZ,
    segmentHitsWallXZ,
    findNearestNavNode,
    getNextPathNode
  };
}
