export const GALLERY_BOUNDS = Object.freeze({
  minX: -10.5,
  maxX: 10.5,
  minZ: -8.5,
  maxZ: 8.5
});

export const PLAYER_SPAWN = Object.freeze({
  x: 0,
  z: 6.2,
  yaw: Math.PI
});

export const EXIT_DOOR = Object.freeze({
  x: 0,
  z: 8.0,
  radius: 2.0
});

export const OBSTACLES = Object.freeze([
  { id: 'pedestal', minX: -1.1, maxX: 1.1, minZ: -1.1, maxZ: 1.1, blocksVision: false },
  { id: 'vip_bar', minX: 8.1, maxX: 10.2, minZ: -3.6, maxZ: 0.4, blocksVision: false },
  { id: 'catering_table', minX: -10.0, maxX: -7.9, minZ: -0.4, maxZ: 3.4, blocksVision: false },
  { id: 'partition_w', minX: -5.4, maxX: -4.6, minZ: -4.6, maxZ: -1.0, blocksVision: true },
  { id: 'partition_e', minX: 4.6, maxX: 5.4, minZ: -4.6, maxZ: -1.0, blocksVision: true },
  { id: 'cocktail_sw', minX: -5.65, maxX: -4.75, minZ: 3.15, maxZ: 4.05, blocksVision: false },
  { id: 'cocktail_se', minX: 4.75, maxX: 5.65, minZ: 3.15, maxZ: 4.05, blocksVision: false },
  { id: 'cocktail_nw', minX: -3.25, maxX: -2.35, minZ: -4.95, maxZ: -4.05, blocksVision: false },
  { id: 'cocktail_ne', minX: 2.35, maxX: 3.25, minZ: -4.95, maxZ: -4.05, blocksVision: false }
]);

export const TASK_DEFS = Object.freeze([
  {
    id: 'painting',
    label: 'Cambiar cuadro principal',
    shortLabel: 'Cuadro',
    x: 0,
    z: -7.45,
    duration: 3.6,
    radius: 1.85
  },
  {
    id: 'key',
    label: 'Robar llave dorada',
    shortLabel: 'Llave VIP',
    x: 7.4,
    z: -1.7,
    duration: 3.0,
    radius: 1.85
  },
  {
    id: 'champagne',
    label: 'Adulterar champagne',
    shortLabel: 'Champagne',
    x: -7.2,
    z: 1.5,
    duration: 3.2,
    radius: 1.85
  },
  {
    id: 'sculpture',
    label: 'Cambiar escultura por patito',
    shortLabel: 'Escultura',
    x: 0,
    z: 0,
    duration: 3.8,
    radius: 2.45
  }
]);

export const BLEND_SPOTS = Object.freeze([
  { id: 'blend_art_nw', label: 'Mirar cuadro', x: -6.8, z: -7.2, lookAtX: -6.8, lookAtZ: -8.5, kind: 'art', radius: 1.85 },
  { id: 'blend_art_ne', label: 'Mirar cuadro', x: 6.8, z: -7.2, lookAtX: 6.8, lookAtZ: -8.5, kind: 'art', radius: 1.85 },
  { id: 'blend_art_pw', label: 'Admirar obra', x: -3.7, z: -2.8, lookAtX: -4.6, lookAtZ: -2.8, kind: 'art', radius: 1.85 },
  { id: 'blend_art_pe', label: 'Admirar obra', x: 3.7, z: -2.8, lookAtX: 4.6, lookAtZ: -2.8, kind: 'art', radius: 1.85 },
  { id: 'blend_drink_w', label: 'Tomar champagne', x: -6.35, z: 3.6, lookAtX: -5.2, lookAtZ: 3.6, kind: 'drink', radius: 1.85 },
  { id: 'blend_drink_e', label: 'Tomar champagne', x: 6.35, z: 3.6, lookAtX: 5.2, lookAtZ: 3.6, kind: 'drink', radius: 1.85 },
  { id: 'blend_chat_w', label: 'Charlar en grupo', x: -2.8, z: -3.3, lookAtX: -2.8, lookAtZ: -4.5, kind: 'chat', radius: 1.85 },
  { id: 'blend_chat_e', label: 'Charlar en grupo', x: 2.8, z: -3.3, lookAtX: 2.8, lookAtZ: -4.5, kind: 'chat', radius: 1.85 }
]);

const EXTRA_WAYPOINTS = [
  { x: -7.5, z: -3.2, lookAtX: -10.5, lookAtZ: -3.2, kind: 'art' },
  { x: 7.5, z: 2.5, lookAtX: 10.5, lookAtZ: 2.5, kind: 'art' },
  { x: -2.4, z: 2.6, lookAtX: 0, lookAtZ: 0, kind: 'art' },
  { x: 2.4, z: 2.6, lookAtX: 0, lookAtZ: 0, kind: 'art' },
  { x: -4.2, z: 6.0, lookAtX: -4.2, lookAtZ: 8.5, kind: 'chat' },
  { x: 4.2, z: 6.0, lookAtX: 4.2, lookAtZ: 8.5, kind: 'chat' },
  { x: -8.2, z: 6.2, lookAtX: -6.0, lookAtZ: 5.0, kind: 'drink' },
  { x: 8.2, z: 6.2, lookAtX: 6.0, lookAtZ: 5.0, kind: 'drink' }
];

const GUARD_ROUTES = [
  [
    { x: -7.6, z: -5.8 },
    { x: 0, z: -5.8 },
    { x: 7.2, z: -5.8 },
    { x: 6.9, z: 1.6 },
    { x: 0, z: 2.6 },
    { x: -6.9, z: 1.6 }
  ],
  [
    { x: 7.0, z: 5.8 },
    { x: -7.0, z: 5.8 },
    { x: -6.8, z: -1.1 },
    { x: 0, z: -2.4 },
    { x: 6.8, z: -1.1 }
  ]
];

function createRng(seed = 1337) {
  let s = (Number(seed) >>> 0) || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function wrapAngle(a) {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function lerpAngle(current, target, t) {
  const diff = wrapAngle(target - current);
  return wrapAngle(current + diff * Math.min(1, t));
}

/**
 * Resolves 2D circle-vs-AABB collisions against gallery walls and furniture.
 */
export function resolveCollision(x, z, radius = 0.36) {
  let px = clamp(x, GALLERY_BOUNDS.minX + radius, GALLERY_BOUNDS.maxX - radius);
  let pz = clamp(z, GALLERY_BOUNDS.minZ + radius, GALLERY_BOUNDS.maxZ - radius);

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < OBSTACLES.length; i++) {
      const box = OBSTACLES[i];
      const closestX = clamp(px, box.minX, box.maxX);
      const closestZ = clamp(pz, box.minZ, box.maxZ);
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq >= radius * radius) continue;

      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        px += (dx / dist) * push;
        pz += (dz / dist) * push;
      } else {
        const dLeft = Math.abs(px - box.minX);
        const dRight = Math.abs(box.maxX - px);
        const dTop = Math.abs(pz - box.minZ);
        const dBottom = Math.abs(box.maxZ - pz);
        const minEdge = Math.min(dLeft, dRight, dTop, dBottom);
        if (minEdge === dLeft) px = box.minX - radius;
        else if (minEdge === dRight) px = box.maxX + radius;
        else if (minEdge === dTop) pz = box.minZ - radius;
        else pz = box.maxZ + radius;
      }
    }
    px = clamp(px, GALLERY_BOUNDS.minX + radius, GALLERY_BOUNDS.maxX - radius);
    pz = clamp(pz, GALLERY_BOUNDS.minZ + radius, GALLERY_BOUNDS.maxZ - radius);
  }

  return { x: px, z: pz };
}

function segmentIntersectsAabb(x1, z1, x2, z2, box) {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dz = z2 - z1;

  const checks = [
    [-dx, x1 - box.minX],
    [dx, box.maxX - x1],
    [-dz, z1 - box.minZ],
    [dz, box.maxZ - z1]
  ];

  for (let i = 0; i < 4; i++) {
    const p = checks[i][0];
    const q = checks[i][1];
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

export function hasLineOfSight(x1, z1, x2, z2) {
  for (let i = 0; i < OBSTACLES.length; i++) {
    const box = OBSTACLES[i];
    if (!box.blocksVision) continue;
    if (segmentIntersectsAabb(x1, z1, x2, z2, box)) {
      return false;
    }
  }
  return true;
}

function pickRandomTarget(rng, avoidX, avoidZ) {
  const pool = [...BLEND_SPOTS, ...EXTRA_WAYPOINTS];
  for (let attempt = 0; attempt < 6; attempt++) {
    const spot = pool[Math.floor(rng() * pool.length)];
    const jitterX = (rng() - 0.5) * 0.65;
    const jitterZ = (rng() - 0.5) * 0.65;
    const resolved = resolveCollision(spot.x + jitterX, spot.z + jitterZ, 0.36);
    if (Math.hypot(resolved.x - avoidX, resolved.z - avoidZ) > 1.4 || attempt === 5) {
      return {
        x: resolved.x,
        z: resolved.z,
        lookAtX: spot.lookAtX,
        lookAtZ: spot.lookAtZ,
        pose: spot.kind || 'chat'
      };
    }
  }
  return { x: 0, z: 3.5, lookAtX: 0, lookAtZ: 0, pose: 'art' };
}

function createPlayerState({ id, name, role, variant, index, x, z, yaw }) {
  return {
    id,
    name: name || 'Jugador',
    role: role === 'inspector' ? 'inspector' : 'infiltrator',
    variant: Number.isFinite(variant) ? variant : index % 6,
    index,
    x,
    z,
    yaw,
    vx: 0,
    vz: 0,
    speed: 0,
    blending: false,
    camouflaged: false,
    acting: false,
    agitation01: 0,
    suspicion: 0,
    peakSuspicion: 0,
    activeTaskId: null,
    nearTaskId: null,
    nearBlendSpotId: null,
    seenByGuard: false,
    caught: false,
    stepPhase: 0
  };
}

/**
 * Creates a deterministic, DOM-free simulation of the gallery vernissage.
 * Supports Single-Player (default) and Authoritative Multiplayer (`players` array).
 */
export function createGallerySim({ mode = 'infiltrator', seed = Date.now(), players = null } = {}) {
  const isMultiplayer = Array.isArray(players) && players.length > 0;
  const normalizedMode = mode === 'inspector' ? 'inspector' : 'infiltrator';
  const rng = createRng(seed);
  const events = [];

  // Build human players list
  const humanPlayers = [];
  if (isMultiplayer) {
    let infSpawnIdx = 0;
    let inspSpawnIdx = 0;
    const infPool = [...BLEND_SPOTS, ...EXTRA_WAYPOINTS];
    const inspOffsets = [-1.4, 1.4, -2.8, 2.8, 0, -4.0, 4.0, 0.7];

    players.forEach((raw, idx) => {
      const role = raw?.role === 'inspector' ? 'inspector' : 'infiltrator';
      let sx = PLAYER_SPAWN.x;
      let sz = PLAYER_SPAWN.z;
      let syaw = PLAYER_SPAWN.yaw;

      if (role === 'infiltrator' && players.some((p) => p?.role === 'inspector')) {
        // In Versus, spawn infiltrators naturally among blend spots so they start disguised
        const spot = infPool[(infSpawnIdx * 3) % infPool.length];
        infSpawnIdx++;
        const res = resolveCollision(spot.x, spot.z, 0.36);
        sx = res.x;
        sz = res.z;
        syaw = Math.atan2(spot.lookAtX - sx, spot.lookAtZ - sz);
      } else {
        const ox = inspOffsets[inspSpawnIdx % inspOffsets.length];
        inspSpawnIdx++;
        const res = resolveCollision(PLAYER_SPAWN.x + ox, PLAYER_SPAWN.z, 0.36);
        sx = res.x;
        sz = res.z;
        syaw = Math.PI;
      }

      humanPlayers.push(
        createPlayerState({
          id: raw?.id || `p_${idx + 1}`,
          name: raw?.name || `Jugador ${idx + 1}`,
          role,
          variant: raw?.variant ?? (idx % 6),
          index: idx,
          x: sx,
          z: sz,
          yaw: syaw
        })
      );
    });
  } else {
    humanPlayers.push(
      createPlayerState({
        id: 'p_1',
        name: 'Jugador',
        role: normalizedMode,
        variant: 0,
        index: 0,
        x: PLAYER_SPAWN.x,
        z: PLAYER_SPAWN.z,
        yaw: PLAYER_SPAWN.yaw
      })
    );
  }

  const infiltratorPlayers = humanPlayers.filter((p) => p.role === 'infiltrator');
  const inspectorPlayers = humanPlayers.filter((p) => p.role === 'inspector');
  const isVersus = isMultiplayer && infiltratorPlayers.length > 0 && inspectorPlayers.length > 0;
  const isCoopInfiltrator = isMultiplayer && infiltratorPlayers.length > 0 && inspectorPlayers.length === 0;
  const isCoopInspector = isMultiplayer && infiltratorPlayers.length === 0 && inspectorPlayers.length > 0;

  const effectiveMode = isMultiplayer
    ? (isVersus ? 'versus' : isCoopInspector ? 'inspector' : 'infiltrator')
    : normalizedMode;

  const hasAiImpostors = !isMultiplayer ? normalizedMode === 'inspector' : isCoopInspector;
  const hasGuards = !isMultiplayer ? normalizedMode === 'infiltrator' : isCoopInfiltrator;

  const roundDuration = hasAiImpostors ? 135 : 150;
  let timeLeft = roundDuration;
  let elapsed = 0;
  let phase = 'playing'; // 'playing' | 'won' | 'lost'
  let endReason = null;
  let winnerRole = null;

  const tasks = TASK_DEFS.map((def) => ({
    id: def.id,
    label: def.label,
    shortLabel: def.shortLabel,
    x: def.x,
    z: def.z,
    duration: def.duration,
    radius: def.radius,
    progress: 0,
    done: false
  }));

  let badgesLeft = isVersus ? Math.max(3, infiltratorPlayers.length * 2 + 1) : 3;
  let impostorsCaught = 0;
  const totalImpostors = isVersus ? infiltratorPlayers.length : (hasAiImpostors ? 2 : 0);

  const guestCount = hasAiImpostors ? 20 : 18;
  const impostorIndices = new Set();
  if (hasAiImpostors) {
    while (impostorIndices.size < totalImpostors) {
      impostorIndices.add(Math.floor(rng() * guestCount));
    }
  }

  const npcs = [];
  for (let i = 0; i < guestCount; i++) {
    const start = pickRandomTarget(rng, 0, 6.2);
    const isImpostor = impostorIndices.has(i);
    const isIdleStart = rng() < 0.45;
    const next = pickRandomTarget(rng, start.x, start.z);
    npcs.push({
      id: `npc_${i}`,
      index: i,
      variant: i % 6,
      x: start.x,
      z: start.z,
      yaw: Math.atan2(start.lookAtX - start.x, start.lookAtZ - start.z),
      speed: 0,
      walkSpeed: isImpostor ? 1.65 + rng() * 0.3 : 1.05 + rng() * 0.4,
      state: isIdleStart ? start.pose : 'walk',
      targetX: next.x,
      targetZ: next.z,
      lookAtX: isIdleStart ? start.lookAtX : next.x,
      lookAtZ: isIdleStart ? start.lookAtZ : next.z,
      nextPose: next.pose,
      timer: isIdleStart ? 2.0 + rng() * 5.0 : 0,
      isImpostor,
      fidgeting: false,
      actingTaskId: null,
      targetTaskId: null,
      caught: false,
      offendedTimer: 0,
      stepPhase: rng() * Math.PI * 2
    });
  }

  const guards = hasGuards
    ? GUARD_ROUTES.map((route, idx) => {
        const p0 = route[0];
        const p1 = route[1];
        return {
          id: `guard_${idx}`,
          index: idx,
          route,
          waypointIndex: 1,
          x: p0.x,
          z: p0.z,
          yaw: Math.atan2(p1.x - p0.x, p1.z - p0.z),
          speed: 1.32,
          range: 8.5,
          halfAngleRad: 0.56,
          pauseTimer: 0,
          alertLevel: 0, // 0..1
          seesPlayer: false,
          stepPhase: idx * 1.7
        };
      })
    : [];

  let prevAlertBand = 0;

  function pushEvent(type, payload = {}) {
    events.push({ type, t: Number(elapsed.toFixed(2)), ...payload });
  }

  function findNearestTask(x, z) {
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      if (task.done) continue;
      const d = Math.hypot(task.x - x, task.z - z);
      if (d <= task.radius && d < bestDist) {
        best = task;
        bestDist = d;
      }
    }
    return best;
  }

  function findNearestBlendSpot(x, z) {
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < BLEND_SPOTS.length; i++) {
      const spot = BLEND_SPOTS[i];
      const d = Math.hypot(spot.x - x, spot.z - z);
      if (d <= spot.radius && d < bestDist) {
        best = spot;
        bestDist = d;
      }
    }
    return best;
  }

  function countDoneTasks() {
    let n = 0;
    for (let i = 0; i < tasks.length; i++) {
      if (tasks[i].done) n++;
    }
    return n;
  }

  function stepNpc(npc, dt) {
    if (npc.caught) {
      npc.speed = 0;
      npc.fidgeting = false;
      npc.actingTaskId = null;
      return;
    }

    if (npc.offendedTimer > 0) {
      npc.offendedTimer = Math.max(0, npc.offendedTimer - dt);
    }

    if (npc.isImpostor && hasAiImpostors) {
      let targetTask = tasks.find((t) => t.id === npc.targetTaskId && !t.done) || null;
      if (!targetTask) {
        const remaining = tasks.filter((t) => !t.done);
        if (remaining.length > 0) {
          targetTask = remaining[Math.floor(rng() * remaining.length)];
          npc.targetTaskId = targetTask.id;
          const angle = rng() * Math.PI * 2;
          const offsetR = targetTask.id === 'sculpture' ? 1.55 : 0.75;
          const pos = resolveCollision(
            targetTask.x + Math.cos(angle) * offsetR,
            targetTask.z + Math.sin(angle) * offsetR,
            0.36
          );
          npc.targetX = pos.x;
          npc.targetZ = pos.z;
          npc.lookAtX = targetTask.x;
          npc.lookAtZ = targetTask.z;
          npc.state = 'walk';
          npc.fidgeting = false;
          npc.actingTaskId = null;
          npc.timer = 0;
        }
      }

      if (targetTask) {
        if (npc.state === 'walk') {
          const dx = npc.targetX - npc.x;
          const dz = npc.targetZ - npc.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.25) {
            const stepDist = Math.min(dist, npc.walkSpeed * dt);
            const moved = resolveCollision(npc.x + (dx / dist) * stepDist, npc.z + (dz / dist) * stepDist, 0.36);
            npc.x = moved.x;
            npc.z = moved.z;
            npc.speed = npc.walkSpeed;
            npc.yaw = lerpAngle(npc.yaw, Math.atan2(dx, dz), dt * 9);
            npc.stepPhase += dt * npc.walkSpeed * 4.5;
            npc.fidgeting = false;
            npc.actingTaskId = null;
            return;
          }
          npc.speed = 0;
          npc.state = 'fidget';
          npc.fidgeting = true;
          npc.timer = 1.25;
          return;
        }

        if (npc.state === 'fidget') {
          npc.speed = 0;
          npc.fidgeting = true;
          npc.actingTaskId = null;
          npc.timer -= dt;
          const baseYaw = Math.atan2(npc.lookAtX - npc.x, npc.lookAtZ - npc.z);
          npc.yaw = lerpAngle(npc.yaw, baseYaw + Math.sin(elapsed * 7.5 + npc.index) * 0.65, dt * 8);
          if (npc.timer <= 0) {
            npc.state = 'sabotage';
            npc.fidgeting = false;
            npc.actingTaskId = targetTask.id;
          }
          return;
        }

        if (npc.state === 'sabotage') {
          npc.speed = 0;
          npc.fidgeting = false;
          npc.actingTaskId = targetTask.id;
          npc.yaw = lerpAngle(npc.yaw, Math.atan2(npc.lookAtX - npc.x, npc.lookAtZ - npc.z), dt * 8);
          targetTask.progress = clamp(targetTask.progress + dt / (targetTask.duration * 2.4), 0, 1);
          if (targetTask.progress >= 1 && !targetTask.done) {
            targetTask.done = true;
            npc.actingTaskId = null;
            npc.targetTaskId = null;
            pushEvent('task_done', { taskId: targetTask.id, label: targetTask.label, by: 'impostor' });
          }
          return;
        }
      }
    }

    if (npc.state === 'walk') {
      const dx = npc.targetX - npc.x;
      const dz = npc.targetZ - npc.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.22) {
        const stepDist = Math.min(dist, npc.walkSpeed * dt);
        const moved = resolveCollision(npc.x + (dx / dist) * stepDist, npc.z + (dz / dist) * stepDist, 0.36);
        npc.x = moved.x;
        npc.z = moved.z;
        npc.speed = npc.walkSpeed;
        npc.yaw = lerpAngle(npc.yaw, Math.atan2(dx, dz), dt * 8);
        npc.stepPhase += dt * npc.walkSpeed * 4.5;
      } else {
        npc.speed = 0;
        npc.state = npc.nextPose || 'art';
        npc.timer = 3.0 + rng() * 5.0;
      }
    } else {
      npc.speed = 0;
      const faceYaw = Math.atan2(npc.lookAtX - npc.x, npc.lookAtZ - npc.z);
      npc.yaw = lerpAngle(npc.yaw, faceYaw, dt * 5);
      npc.timer -= dt;
      if (npc.timer <= 0) {
        const next = pickRandomTarget(rng, npc.x, npc.z);
        npc.targetX = next.x;
        npc.targetZ = next.z;
        npc.lookAtX = next.lookAtX;
        npc.lookAtZ = next.lookAtZ;
        npc.nextPose = next.pose;
        npc.state = 'walk';
      }
    }
  }

  function stepGuard(guard, dt, targets) {
    if (guard.pauseTimer > 0) {
      guard.pauseTimer = Math.max(0, guard.pauseTimer - dt);
      guard.speed = 0;
    } else {
      const wp = guard.route[guard.waypointIndex];
      const dx = wp.x - guard.x;
      const dz = wp.z - guard.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.2) {
        const stepDist = Math.min(dist, 1.32 * dt);
        const moved = resolveCollision(guard.x + (dx / dist) * stepDist, guard.z + (dz / dist) * stepDist, 0.38);
        guard.x = moved.x;
        guard.z = moved.z;
        guard.speed = 1.32;
        guard.yaw = lerpAngle(guard.yaw, Math.atan2(dx, dz), dt * 7);
        guard.stepPhase += dt * 1.32 * 4.2;
      } else {
        guard.waypointIndex = (guard.waypointIndex + 1) % guard.route.length;
        guard.pauseTimer = 1.2 + rng() * 1.1;
      }
    }

    const seenIds = [];
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      if (t.caught) continue;
      const toX = t.x - guard.x;
      const toZ = t.z - guard.z;
      const dist = Math.hypot(toX, toZ);
      if (dist <= guard.range) {
        const angleTo = Math.atan2(toX, toZ);
        const diff = Math.abs(wrapAngle(angleTo - guard.yaw));
        if (diff <= guard.halfAngleRad && hasLineOfSight(guard.x, guard.z, t.x, t.z)) {
          seenIds.push(t.id);
        }
      }
    }
    guard.seesPlayer = seenIds.length > 0;
    return seenIds;
  }

  function applyPlayerInput(p, dt, inp = {}) {
    if (p.caught) {
      p.vx = 0;
      p.vz = 0;
      p.speed = 0;
      p.acting = false;
      p.blending = false;
      p.camouflaged = false;
      p.activeTaskId = null;
      return;
    }

    if (Number.isFinite(inp.x) && Number.isFinite(inp.z)) {
      const resolved = resolveCollision(inp.x, inp.z, 0.36);
      p.vx = (resolved.x - p.x) / dt;
      p.vz = (resolved.z - p.z) / dt;
      p.x = resolved.x;
      p.z = resolved.z;
      p.speed = Number.isFinite(inp.speed) ? inp.speed : Math.hypot(p.vx, p.vz);
    } else {
      p.vx = 0;
      p.vz = 0;
      p.speed = 0;
    }

    if (p.speed > 0.1) {
      p.stepPhase += dt * Math.min(3.5, p.speed) * 4.5;
    }

    if (Number.isFinite(inp.yaw)) {
      p.yaw = wrapAngle(inp.yaw);
    }

    p.agitation01 = clamp(Number(inp.agitation01) || 0, 0, 1);

    const nearTask = findNearestTask(p.x, p.z);
    const nearBlend = findNearestBlendSpot(p.x, p.z);
    p.nearTaskId = nearTask ? nearTask.id : null;
    p.nearBlendSpotId = nearBlend ? nearBlend.id : null;

    const wantsAct = Boolean(inp.acting);
    const wantsBlend = Boolean(inp.blending) && !wantsAct;

    p.blending = p.role === 'infiltrator' && wantsBlend;
    p.camouflaged =
      p.role === 'infiltrator' &&
      wantsBlend &&
      Boolean(nearBlend) &&
      p.speed < 0.35 &&
      p.agitation01 < 0.45;

    if (p.role === 'infiltrator' && wantsAct && nearTask) {
      p.acting = true;
      p.activeTaskId = nearTask.id;
      nearTask.progress = clamp(nearTask.progress + dt / nearTask.duration, 0, 1);
      if (nearTask.progress >= 1 && !nearTask.done) {
        nearTask.done = true;
        pushEvent('task_done', { taskId: nearTask.id, label: nearTask.label, by: p.id });
        if (countDoneTasks() === tasks.length) {
          pushEvent('all_tasks_done', {});
        }
      }
    } else {
      p.acting = false;
      p.activeTaskId = null;
    }
  }

  function stepGuardsForTargets(dt, targets) {
    const threats = new Map();
    const seenMap = new Map();
    for (let i = 0; i < targets.length; i++) {
      threats.set(targets[i].id, 0);
      seenMap.set(targets[i].id, false);
    }

    for (let i = 0; i < guards.length; i++) {
      const g = guards[i];
      const seenIds = stepGuard(g, dt, targets);
      let maxAlertTarget = 0;
      for (let j = 0; j < seenIds.length; j++) {
        const pid = seenIds[j];
        const p = targets.find((item) => item.id === pid);
        if (!p) continue;
        seenMap.set(pid, true);
        let threat = 0;
        if (!p.camouflaged) {
          if (p.acting) threat += 48;
          if (p.speed > 2.25) threat += 26;
          if (p.agitation01 > 0.55) threat += 18;
        }
        threats.set(pid, Math.max(threats.get(pid) || 0, threat));
        const aTarget = threat > 0 ? 1 : p.camouflaged ? 0 : 0.35;
        maxAlertTarget = Math.max(maxAlertTarget, aTarget);
      }
      if (seenIds.length > 0) {
        g.alertLevel = clamp(g.alertLevel + (maxAlertTarget - g.alertLevel) * Math.min(1, dt * 6), 0, 1);
      } else {
        g.alertLevel = clamp(g.alertLevel - dt * 1.4, 0, 1);
      }
    }

    let highestSuspicion = 0;
    for (let i = 0; i < targets.length; i++) {
      const p = targets[i];
      if (p.caught) continue;
      const seen = Boolean(seenMap.get(p.id));
      const rate = threats.get(p.id) || 0;
      p.seenByGuard = seen;

      if (p.camouflaged) {
        p.suspicion = clamp(p.suspicion - 20 * dt, 0, 100);
      } else if (rate > 0) {
        p.suspicion = clamp(p.suspicion + rate * dt, 0, 100);
      } else if (!seen) {
        p.suspicion = clamp(p.suspicion - 8 * dt, 0, 100);
      }
      p.peakSuspicion = Math.max(p.peakSuspicion, p.suspicion);
      highestSuspicion = Math.max(highestSuspicion, p.suspicion);
    }

    const alertBand = highestSuspicion >= 70 ? 2 : highestSuspicion >= 30 ? 1 : 0;
    if (alertBand > prevAlertBand) {
      pushEvent('guard_alert', { band: alertBand, suspicion: Math.round(highestSuspicion) });
    }
    prevAlertBand = alertBand;
  }

  function stepCore(dtRaw, inputsById) {
    const dt = Math.min(0.1, Math.max(0.001, Number(dtRaw) || 0.016));
    if (phase !== 'playing') {
      return getSnapshot();
    }

    elapsed += dt;
    timeLeft = Math.max(0, timeLeft - dt);

    for (let i = 0; i < humanPlayers.length; i++) {
      const p = humanPlayers[i];
      applyPlayerInput(p, dt, inputsById[p.id] || {});
    }

    for (let i = 0; i < npcs.length; i++) {
      stepNpc(npcs[i], dt);
    }

    if (hasGuards) {
      stepGuardsForTargets(dt, infiltratorPlayers);
      for (let i = 0; i < infiltratorPlayers.length; i++) {
        const p = infiltratorPlayers[i];
        if (!p.caught && p.suspicion >= 100) {
          p.caught = true;
          p.acting = false;
          p.blending = false;
          p.camouflaged = false;
          pushEvent('player_caught', { playerId: p.id, name: p.name, reason: 'guard' });
        }
      }
      if (infiltratorPlayers.every((p) => p.caught)) {
        phase = 'lost';
        winnerRole = 'inspector';
        endReason = 'caught';
        pushEvent('game_over', { outcome: 'lost', winnerRole, reason: 'caught' });
      }
    }

    if (phase === 'playing' && (infiltratorPlayers.length > 0)) {
      if (countDoneTasks() === tasks.length) {
        const escaped = infiltratorPlayers.some(
          (p) => !p.caught && Math.hypot(p.x - EXIT_DOOR.x, p.z - EXIT_DOOR.z) <= EXIT_DOOR.radius
        );
        if (escaped) {
          phase = 'won';
          winnerRole = 'infiltrator';
          endReason = 'escaped';
          pushEvent('game_over', { outcome: 'won', winnerRole, reason: 'escaped' });
        }
      }
    }

    if (phase === 'playing' && hasAiImpostors && countDoneTasks() === tasks.length) {
      phase = 'lost';
      winnerRole = 'infiltrator';
      endReason = 'impostors_finished';
      pushEvent('game_over', { outcome: 'lost', winnerRole, reason: 'impostors_finished' });
    }

    if (phase === 'playing' && timeLeft <= 0) {
      if (isVersus) {
        phase = 'won';
        winnerRole = 'inspector';
        endReason = 'timeout';
        pushEvent('game_over', { outcome: 'won', winnerRole, reason: 'timeout' });
      } else {
        phase = 'lost';
        winnerRole = null;
        endReason = 'timeout';
        pushEvent('game_over', { outcome: 'lost', winnerRole: null, reason: 'timeout' });
      }
    }

    return getSnapshot();
  }

  function step(dtRaw = 0.016, playerInput = {}) {
    const primary = humanPlayers[0];
    return stepCore(dtRaw, primary ? { [primary.id]: playerInput } : {});
  }

  function stepMultiplayer(dtRaw = 0.016, inputsByPlayerId = {}) {
    return stepCore(dtRaw, inputsByPlayerId || {});
  }

  function accuseTarget(actorId, targetId) {
    if (phase !== 'playing') {
      return { ok: false, reason: 'unavailable' };
    }
    const actor = humanPlayers.find((p) => p.id === actorId);
    if (isMultiplayer) {
      if (!actor || actor.role !== 'inspector' || actor.caught) {
        return { ok: false, reason: 'not_inspector' };
      }
    } else if (normalizedMode !== 'inspector') {
      return { ok: false, reason: 'unavailable' };
    }

    // 1. Check if target is a human infiltrator (Versus)
    if (isVersus) {
      const targetPlayer = humanPlayers.find((p) => p.id === targetId);
      if (targetPlayer) {
        if (targetPlayer.role !== 'infiltrator' || targetPlayer.caught) {
          return { ok: false, reason: 'invalid_target' };
        }
        targetPlayer.caught = true;
        targetPlayer.acting = false;
        targetPlayer.blending = false;
        targetPlayer.camouflaged = false;
        impostorsCaught++;
        pushEvent('accuse_hit', {
          actorId,
          targetId: targetPlayer.id,
          npcId: targetPlayer.id,
          targetName: targetPlayer.name,
          impostorsCaught,
          totalImpostors
        });
        if (infiltratorPlayers.every((p) => p.caught)) {
          phase = 'won';
          winnerRole = 'inspector';
          endReason = 'caught_all';
          pushEvent('game_over', { outcome: 'won', winnerRole, reason: 'caught_all' });
        }
        return { ok: true, hit: true, impostorsCaught, totalImpostors };
      }
    }

    // 2. Check if target is an NPC
    const npc = npcs.find((n) => n.id === targetId);
    if (!npc || npc.caught) {
      return { ok: false, reason: 'invalid_npc' };
    }

    if (npc.isImpostor && hasAiImpostors) {
      npc.caught = true;
      npc.state = 'caught';
      npc.fidgeting = false;
      npc.actingTaskId = null;
      impostorsCaught++;
      pushEvent('accuse_hit', {
        actorId,
        targetId: npc.id,
        npcId: npc.id,
        impostorsCaught,
        totalImpostors
      });
      if (impostorsCaught >= totalImpostors) {
        phase = 'won';
        winnerRole = 'inspector';
        endReason = 'caught_all';
        pushEvent('game_over', { outcome: 'won', winnerRole, reason: 'caught_all' });
      }
      return { ok: true, hit: true, impostorsCaught, totalImpostors };
    }

    badgesLeft = Math.max(0, badgesLeft - 1);
    npc.offendedTimer = 2.5;
    pushEvent('accuse_miss', { actorId, npcId: npc.id, badgesLeft });
    if (badgesLeft <= 0) {
      phase = isVersus ? 'won' : 'lost';
      winnerRole = 'infiltrator';
      endReason = 'no_badges';
      pushEvent('game_over', { outcome: phase, winnerRole, reason: 'no_badges' });
    }
    return { ok: true, hit: false, badgesLeft };
  }

  function accuseNpc(npcId) {
    return accuseTarget(humanPlayers[0]?.id || 'p_1', npcId);
  }

  function getSnapshot() {
    const doneTasks = countDoneTasks();
    const primary = humanPlayers[0];
    return {
      isMultiplayer,
      isVersus,
      mode: effectiveMode,
      phase,
      winnerRole,
      endReason,
      elapsed,
      timeLeft,
      roundDuration,
      doneTasks,
      totalTasks: tasks.length,
      exitUnlocked: (infiltratorPlayers.length > 0) && doneTasks === tasks.length,
      badgesLeft,
      impostorsCaught,
      totalImpostors,
      player: primary ? { ...primary } : null,
      players: humanPlayers.map((p) => ({ ...p })),
      tasks: tasks.map((t) => ({ ...t })),
      npcs: npcs.map((n) => ({
        id: n.id,
        index: n.index,
        variant: n.variant,
        x: n.x,
        z: n.z,
        yaw: n.yaw,
        speed: n.speed,
        state: n.state,
        fidgeting: n.fidgeting,
        actingTaskId: n.actingTaskId,
        caught: n.caught,
        offendedTimer: n.offendedTimer,
        stepPhase: n.stepPhase,
        isImpostor: phase !== 'playing' ? n.isImpostor : undefined
      })),
      guards: guards.map((g) => ({
        id: g.id,
        index: g.index,
        x: g.x,
        z: g.z,
        yaw: g.yaw,
        speed: g.speed,
        range: g.range,
        halfAngleRad: g.halfAngleRad,
        alertLevel: g.alertLevel,
        seesPlayer: g.seesPlayer,
        stepPhase: g.stepPhase
      }))
    };
  }

  function consumeEvents() {
    if (!events.length) return [];
    return events.splice(0, events.length);
  }

  return {
    step,
    stepMultiplayer,
    accuseNpc,
    accuseTarget,
    getSnapshot,
    consumeEvents
  };
}
