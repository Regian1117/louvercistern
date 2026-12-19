export function resolveCrouchCornerSnap(state, dx, dy, dt) {
  // Inputs are analog axes. Walls use top-left coordinates, columns use centers.
  const player = state.player;
  const input = state.input ?? {};
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const radius = Math.max(1, player.radius ?? 8);
  const epsilon = 0.001;
  const walk = Math.max(0, player.walkSpeed ?? player.speed ?? 90);
  const crouch = Boolean(input.crouch ?? player.crouching);
  const duration = Number.isFinite(dt) && !state.paused && !player.captured
    && !state.completed ? Math.max(0, dt) : 0;
  const origin = { x: player.x, y: player.y };
  const motion = player.motion ??= {
    vx: 0, vy: 0, facingX: 1, facingY: 0,
    dashX: 0, dashY: 0, dashLeft: 0, dashBuffer: 0,
    dashHeld: false, snapLeft: 0, snapX: 0, snapY: 0,
  };
  const stats = state.stats ??= {};
  const walls = state.walls ?? [];
  const columns = state.columns ?? [];
  const bounds = state.bounds;
  const contacts = new Set();
  const normals = [];
  let x = origin.x;
  let y = origin.y;
  let traveled = 0;
  let snapped = false;
  let dashed = false;
  let blocked = false;
  let ax = Number.isFinite(dx) ? dx : 0;
  let ay = Number.isFinite(dy) ? dy : 0;
  const amplitude = Math.hypot(ax, ay);
  if (amplitude < 0.08) {
    ax = 0;
    ay = 0;
  } else {
    ax /= Math.max(1, amplitude);
    ay /= Math.max(1, amplitude);
    if (duration) {
      motion.facingX = dx / amplitude;
      motion.facingY = dy / amplitude;
    }
  }
  if (duration) {
    if (input.dash && !motion.dashHeld) motion.dashBuffer = 0.16;
    motion.dashHeld = Boolean(input.dash);
    player.crouching = crouch;
    player.dashCooldown ??= 0;
  }
  function collision(px, py) {
    let best = null;
    function consider(object, nx, ny, depth) {
      if (depth > 1e-7 && (!best || depth > best.depth)) {
        best = { object, nx, ny, depth };
      }
    }
    if (bounds) {
      const left = bounds.x ?? 0;
      const top = bounds.y ?? 0;
      consider(bounds, 1, 0, left + radius - px);
      consider(bounds, -1, 0, px + radius - left - bounds.width);
      consider(bounds, 0, 1, top + radius - py);
      consider(bounds, 0, -1, py + radius - top - bounds.height);
    }
    for (const column of columns) {
      if (column.solid === false) continue;
      const rx = px - column.x;
      const ry = py - column.y;
      const span = Math.hypot(rx, ry);
      const reach = radius + (column.radius ?? column.r ?? 12);
      if (span >= reach) continue;
      consider(column, span ? rx / span : 1, span ? ry / span : 0, reach - span);
    }
    for (const wall of walls) {
      if (wall.solid === false || wall.open) continue;
      const left = wall.x;
      const top = wall.y;
      const right = left + (wall.width ?? wall.w);
      const bottom = top + (wall.height ?? wall.h);
      const rx = px - clamp(px, left, right);
      const ry = py - clamp(py, top, bottom);
      const span = Math.hypot(rx, ry);
      if (span >= radius) continue;
      if (span > 0) {
        consider(wall, rx / span, ry / span, radius - span);
      } else {
        const edge = Math.min(px - left, right - px, py - top, bottom - py);
        if (edge === px - left) consider(wall, -1, 0, edge + radius);
        else if (edge === right - px) consider(wall, 1, 0, edge + radius);
        else if (edge === py - top) consider(wall, 0, -1, edge + radius);
        else consider(wall, 0, 1, edge + radius);
      }
    }
    return best;
  }
  function register(hit) {
    if (!contacts.has(hit.object)) {
      contacts.add(hit.object);
      normals.push({ x: hit.nx, y: hit.ny });
    }
    const inward = motion.vx * hit.nx + motion.vy * hit.ny;
    if (inward < 0) {
      motion.vx -= inward * hit.nx;
      motion.vy -= inward * hit.ny;
    }
  }
  function assist(hit, mx, my) {
    // Nudge only toward an edge that clears within a fraction of a body width.
    const stride = Math.hypot(mx, my);
    if (!crouch || motion.dashLeft || !stride || hit.object === bounds) return false;
    const tx = -hit.ny;
    const ty = hit.nx;
    const intent = tx * ax + ty * ay;
    const previous = tx * motion.snapX + ty * motion.snapY;
    const preferred = Math.sign(intent || (motion.snapLeft && previous) || 1);
    const reach = Math.min(radius * 0.85, 7);
    for (const sign of [preferred, -preferred]) {
      if (sign * intent < -0.1) continue;
      const sx = tx * sign;
      const sy = ty * sign;
      for (let offset = 0.5; offset <= reach; offset += 0.5) {
        const px = x + sx * offset;
        const py = y + sy * offset;
        if (collision(px, py)) break;
        if (collision(px + mx, py + my)) continue;
        const shift = Math.min(stride, offset);
        if (collision(x + sx * shift, y + sy * shift)) break;
        x += sx * shift;
        y += sy * shift;
        motion.snapX = sx;
        motion.snapY = sy;
        motion.snapLeft = 0.12;
        snapped = true;
        return true;
      }
    }
    return false;
  }
  function move(mx, my) {
    const ox = x;
    const oy = y;
    let px = x + mx;
    let py = y + my;
    for (let pass = 0; pass < 6; pass++) {
      const hit = collision(px, py);
      if (!hit) {
        x = px;
        y = py;
        return;
      }
      register(hit);
      const tangent = Math.abs(mx * hit.ny - my * hit.nx);
      if (!pass && tangent < Math.hypot(mx, my) * 0.25 && assist(hit, mx, my)) return;
      px += hit.nx * (hit.depth + epsilon);
      py += hit.ny * (hit.depth + epsilon);
      if (Math.hypot(px - ox, py - oy) < epsilon * 2) {
        blocked = true;
      }
    }
    blocked = true;
  }
  function tryDash() {
    const cost = player.dashCost ?? 20;
    if (!motion.dashBuffer || motion.dashLeft || player.dashCooldown > 0) return;
    if ((player.stamina ?? 100) < cost || player.rooted) return;
    motion.dashX = motion.facingX;
    motion.dashY = motion.facingY;
    motion.dashLeft = player.dashDuration ?? 0.32;
    motion.dashBuffer = 0;
    player.dashCooldown = player.dashRecovery ?? 1.15;
    if (player.stamina != null) player.stamina -= cost;
    stats.dashes = (stats.dashes ?? 0) + 1;
    dashed = true;
  }
  let left = duration;
  while (left > 1e-8) {
    tryDash();
    const speed = Math.max(1, player.dashSpeed ?? 260, walk, Math.hypot(motion.vx, motion.vy));
    const step = Math.min(left, 1 / 90, radius * 0.35 / speed, motion.dashLeft || Infinity);
    const ox = x;
    const oy = y;
    if (player.rooted) {
      motion.vx = motion.vy = 0;
      motion.dashLeft = 0;
    } else if (motion.dashLeft > 0) {
      motion.vx = motion.dashX * (player.dashSpeed ?? 260);
      motion.vy = motion.dashY * (player.dashSpeed ?? 260);
    } else {
      const target = walk * (crouch ? 0.48 : 1);
      const blend = 1 - Math.exp(-(ax || ay ? 24 : 32) * step);
      motion.vx += (ax * target - motion.vx) * blend;
      motion.vy += (ay * target - motion.vy) * blend;
    }
    move(motion.vx * step, motion.vy * step);
    const span = Math.hypot(x - ox, y - oy);
    traveled += span;
    if (crouch && !motion.dashLeft) {
      stats.crouchDistance = (stats.crouchDistance ?? 0) + span;
    }
    for (const key of ["dashLeft", "dashBuffer", "snapLeft"]) {
      motion[key] = Math.max(0, motion[key] - step);
    }
    player.dashCooldown = Math.max(0, player.dashCooldown - step);
    left -= step;
  }
  player.x = x;
  player.y = y;
  player.dashing = motion.dashLeft > 0;
  player.moving = traveled > epsilon;
  stats.distance = (stats.distance ?? 0) + traveled;
  const loudness = player.dashing || dashed ? 1.8 : crouch ? 0.2 : 1;
  player.noise = player.silent || !player.moving ? 0 : loudness;
  return {
    x, y, dx: x - origin.x, dy: y - origin.y, traveled,
    vx: motion.vx, vy: motion.vy, snapped, blocked, dashed,
    contacts: [...contacts], normals, noise: player.noise,
    buffered: motion.dashBuffer > 0, dashRemaining: motion.dashLeft,
  };
}
