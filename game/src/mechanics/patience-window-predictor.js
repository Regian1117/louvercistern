export function computePatienceCrossingAdvice(state) {
  // Forecast on copies so asking for advice never advances a patrol.
  const player = state.player;
  const goal = state.crossingTarget ?? state.targetPoint ?? state.exit;
  const valid = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
  if (!valid(player) || !valid(goal)) {
    return { action: "wait", reason: "Choose a crossing point", windows: [], guards: [] };
  }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const length = distance(player, goal);
  const walkSpeed = Math.max(1, player.walkSpeed ?? player.speed ?? 90);
  const dashSpeed = Math.max(walkSpeed, player.dashSpeed ?? 260);
  const dashTime = player.dashDuration ?? 0.32;
  const dashLength = Math.min(length, dashTime * dashSpeed);
  const walkDuration = length / walkSpeed;
  const dashDuration = dashLength / dashSpeed + (length - dashLength) / walkSpeed;
  const horizon = 8;
  const tick = 0.1;
  const now = state.time ?? state.elapsed ?? 0;
  const modifiers = state.patrolModifiers ?? {};
  const radius = player.radius ?? 8;
  const guards = (state.guards ?? []).filter(g => valid(g) && !g.disabled);
  const uncertain = guards.some(g => g.chasing || g.gadgetLure);
  const segment = fraction => ({
    x: player.x + (goal.x - player.x) * fraction,
    y: player.y + (goal.y - player.y) * fraction,
  });
  const midpoint = segment(0.5);
  const cap = Math.min(12, walkDuration);
  const frames = Math.ceil((horizon + cap) / tick) + 2;
  function project(guard, id) {
    const route = (guard.waypoints ?? guard.path ?? []).filter(valid);
    let index = guard.waypointIndex ?? guard.targetIndex ?? 0;
    if (!route[index]) index = 0;
    let direction = guard.direction === -1 ? -1 : 1;
    const speed = Math.max(0, guard.speed ?? 45)
      * (modifiers.speed ?? 1) * (guard.gadgetSpeed ?? 1);
    const range = (guard.visionRange ?? guard.range ?? 145)
      * (modifiers.sight ?? 1) * (guard.gadgetVision ?? 1);
    const fov = guard.fov ?? Math.PI / 2;
    const half = (fov > Math.PI * 2 ? fov * Math.PI / 180 : fov) / 2;
    let x = guard.x;
    let y = guard.y;
    let angle = guard.angle ?? guard.facingAngle ?? 0;
    let pause = Math.max(0, guard.waitRemaining ?? 0);
    let lure = guard.gadgetLure;
    const arrivals = [];
    const samples = [];
    function advanceIndex() {
      if (route.length < 2) return;
      if (guard.pingPong && !route[index + direction]) direction *= -1;
      index = (index + direction + route.length) % route.length;
    }
    for (let frame = 0; frame < frames; frame++) {
      const time = frame * tick;
      samples.push({ x, y, cos: Math.cos(angle), sin: Math.sin(angle) });
      let remaining = tick;
      let limit = route.length + 4;
      while (remaining > 1e-8 && limit-- > 0) {
        if (pause > 0) {
          const used = Math.min(remaining, pause);
          pause -= used;
          remaining -= used;
          continue;
        }
        if (lure && lure.until <= now + time) lure = null;
        const next = lure ?? route[index];
        if (!next || !speed) {
          angle += (guard.turnRate ?? 0) * remaining;
          break;
        }
        const dx = next.x - x;
        const dy = next.y - y;
        const span = Math.hypot(dx, dy);
        if (span > 1e-6) angle = Math.atan2(dy, dx);
        const travel = span / speed;
        if (travel > remaining) {
          x += dx * remaining / travel;
          y += dy * remaining / travel;
          break;
        }
        x = next.x;
        y = next.y;
        remaining -= travel;
        if (lure) break;
        if (arrivals.length < 12) {
          arrivals.push({ index, eta: time + tick - remaining, x, y });
        }
        pause = Math.max(0, next.wait ?? guard.waypointWait ?? 0);
        if (route.length === 1) {
          pause = Infinity;
          break;
        }
        advanceIndex();
      }
    }
    return { id: guard.id ?? id, samples, arrivals, range, half };
  }
  const tracks = guards.map(project);
  function threat(track, frame, point) {
    const pose = track.samples[frame];
    if (!pose || !track.range) return 0;
    const dx = point.x - pose.x;
    const dy = point.y - pose.y;
    const span = Math.hypot(dx, dy);
    if (span > track.range + radius) return 0;
    const dot = dx * pose.cos + dy * pose.sin;
    const margin = Math.asin(Math.min(1, radius / Math.max(1, span)));
    if (dot < span * Math.cos(Math.min(Math.PI, track.half + margin))) return 0;
    if (state.hasLineOfSight?.(pose, point) === false) return 0;
    return 0.45 + 0.55 * Math.max(0, 1 - span / track.range);
  }
  const steam = state.gadgetBelt?.hud?.find(item => item.id === "steam");
  const canSteam = Boolean(steam?.ready && length / 2 <= steam.range);
  const canDash = !(player.dashCooldown > 0) && !player.dashing
    && (player.stamina ?? 100) >= (player.dashCost ?? 20);
  function evaluate(start, mode) {
    const sprint = mode === "dash";
    const duration = sprint ? dashDuration : walkDuration;
    const count = Math.max(1, Math.ceil(duration / tick));
    let exposure = 0;
    let worst = 0;
    let firstSeen = null;
    const sources = new Set();
    for (let i = 0; i <= count; i++) {
      const t = duration * i / count;
      const traveled = sprint
        ? Math.min(dashLength, t * dashSpeed)
          + Math.max(0, t - dashLength / dashSpeed) * walkSpeed
        : t * walkSpeed;
      const point = segment(length ? Math.min(1, traveled / length) : 1);
      const frame = start + Math.round(t / tick);
      let risk = 0;
      for (const track of tracks) {
        const value = threat(track, frame, point);
        if (value) sources.add(track.id);
        risk = Math.max(risk, value);
      }
      if (mode === "steam" && t <= steam.duration && distance(point, midpoint) <= steam.radius) {
        risk *= 0.18;
      }
      if (sprint && t < dashTime) risk *= 1.6;
      if (risk && firstSeen === null) firstSeen = t;
      worst = Math.max(worst, risk);
      exposure += risk * duration / count * (i === 0 || i === count ? 0.5 : 1);
    }
    const gain = exposure * 42;
    return {
      mode, duration, exposure, firstSeen, sources: [...sources],
      risk: Math.min(100, Math.round(gain + worst * 12)),
      projectedMeter: Math.min(100, (state.suspicion ?? 0) + gain),
      clear: worst === 0,
    };
  }
  const summaries = tracks.map(track => ({
    id: track.id, waypoints: track.arrivals,
    nextEta: track.arrivals[0]?.eta ?? null,
    watching: threat(track, 0, midpoint) > 0,
  }));
  if (walkDuration > cap) {
    return {
      action: "wait", reason: "Choose a closer waypoint for a reliable forecast",
      guards: summaries, windows: [], uncertain: true,
    };
  }
  const windows = [];
  let open = null;
  let waitingSafe = true;
  const walk = evaluate(0, "walk");
  for (let i = 0; i <= horizon / tick; i++) {
    if (i && tracks.some(track => threat(track, i, player))) waitingSafe = false;
    const clear = waitingSafe && (i ? evaluate(i, "walk") : walk).clear;
    if (clear && !open) {
      open = { start: i * tick, end: i * tick, duration: walkDuration };
      windows.push(open);
    }
    if (clear) open.end = i * tick;
    else open = null;
  }
  const dash = canDash ? evaluate(0, "dash") : null;
  const cloud = canSteam ? evaluate(0, "steam") : null;
  const safe = windows.find(w => w.end - w.start >= 0.29);
  let action = "wait";
  let reason = "Stay covered and reassess the patrol";
  if (walk.clear && safe?.start === 0) {
    action = "walk";
    reason = "Cross now while the route is clear";
  } else if (dash?.clear && (!safe || safe.start > 1)) {
    action = "dash";
    reason = "Dash before the patrol turns";
  } else if (safe) {
    reason = "Wait " + safe.start.toFixed(1) + "s for a clear crossing";
  } else if (cloud && cloud.risk < walk.risk && cloud.projectedMeter < 90
      && cloud.risk < (dash?.risk ?? Infinity)) {
    action = "steam";
    reason = "Screen the midpoint and cross immediately";
  } else if (dash && dash.risk < walk.risk && dash.projectedMeter < 80) {
    action = "dash";
    reason = "A short dash limits exposure";
  }
  return {
    action, reason, windows, guards: summaries, uncertain,
    waitSeconds: action === "wait" ? safe?.start ?? null : 0,
    steamTarget: canSteam ? midpoint : null,
    options: { walk, dash, steam: cloud }, horizon, resolution: tick,
  };
}
