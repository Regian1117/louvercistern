export function auditAllConservatoryGhostRoutes(courts) {
  const entries = Array.isArray(courts) ? courts : courts?.courts ?? [];
  const rooms = entries.flatMap(entry =>
    Array.isArray(entry) ? entry : entry?.courts ?? [entry]);
  const results = [];
  const issues = [];
  const wings = Array.from({ length: 6 }, (_, index) => ({
    index, checked: 0, reachable: 0, ghost: 0, passed: 0
  }));

  function point(p) {
    const x = p?.x ?? p?.[0];
    const y = p?.y ?? p?.[1];
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
  }

  function distance(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dot = (p.x - a.x) * dx + (p.y - a.y) * dy;
    const t = Math.max(0, Math.min(1, dot / (dx * dx + dy * dy || 1)));
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  }

  function intersects(a, b, c, d) {
    const side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  }

  function separation(a, b, c, d) {
    if (intersects(a, b, c, d)) return 0;
    return Math.min(distance(a, c, d), distance(b, c, d), distance(c, a, b), distance(d, a, b));
  }

  function inspect(court, report) {
    const errors = report.errors;
    const bounds = court.bounds ?? court;
    const left = bounds.left ?? bounds.x ?? 0;
    const top = bounds.top ?? bounds.y ?? 0;
    const width = bounds.width ?? bounds.w ?? bounds.right - left;
    const height = bounds.height ?? bounds.h ?? bounds.bottom - top;
    const radius = court.playerRadius ?? court.spawn?.radius ?? Math.min(width, height) / 100;
    if (![left, top, width, height, radius].every(Number.isFinite)
      || radius < 0 || width <= 2 * radius || height <= 2 * radius) {
      errors.push("Invalid playable bounds or player radius");
      return;
    }
    const start = point(court.spawn ?? court.start ?? court.entry ?? court.playerStart);
    const exit = point(court.exit ?? court.goal ?? court.extraction);
    const relics = court.relics ?? (court.relic ? [court.relic] : []);
    const goals = [...relics.filter(r => !r?.optional).map(point), exit];
    if (!start || goals.some(p => !p)) {
      errors.push("Missing spawn, required relic or exit coordinates");
      return;
    }
    const inside = (p, margin) => p.x >= left + margin && p.x <= left + width - margin
      && p.y >= top + margin && p.y <= top + height - margin;
    const solids = [];
    for (const shape of [...(court.pillars ?? []), ...(court.walls ?? [])]) {
      const p = point(shape);
      const r = shape.r ?? shape.radius ?? shape[2];
      const w = shape.w ?? shape.width;
      const h = shape.h ?? shape.height;
      if (p && Number.isFinite(r) && r >= 0) {
        solids.push((a, b) => distance(p, a, b) - r);
      } else if (p && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        const corners = [p, { x: p.x + w, y: p.y }, { x: p.x + w, y: p.y + h },
          { x: p.x, y: p.y + h }];
        solids.push((a, b) => {
          if (a.x >= p.x && a.x <= p.x + w && a.y >= p.y && a.y <= p.y + h) return 0;
          let gap = Infinity;
          for (let i = 0; i < 4; i++) {
            gap = Math.min(gap, separation(a, b, corners[i], corners[(i + 1) % 4]));
          }
          return gap;
        });
      } else errors.push("Malformed obstacle");
    }
    const clear = (a, b, margin) => inside(a, margin) && inside(b, margin)
      && solids.every(gap => gap(a, b) > margin);
    report.pillarClearance = [start, ...goals].every(p => clear(p, p, radius));
    if (!report.pillarClearance) errors.push("Objective or spawn lacks clearance");

    // Exclude the whole swept patrol envelope, including the closing leg.
    const hazards = [];
    report.patrolLoops = true;
    const patrols = court.patrols ?? court.guards ?? court.wardens ?? [];
    for (const guard of patrols) {
      const path = guard.path ?? guard.route ?? guard.waypoints ?? guard.patrol
        ?? (Array.isArray(guard) ? guard : [guard]);
      const nodes = path.map(point);
      const body = guard.radius ?? guard.r ?? radius;
      const sight = guard.visionRange ?? guard.sightRange ?? guard.range ?? body;
      if (!nodes.length || nodes.some(p => !p) || !Number.isFinite(body) || body < 0
        || !Number.isFinite(sight) || sight < 0) {
        report.patrolLoops = false;
        continue;
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const b = nodes[(i + 1) % nodes.length];
        if (!clear(a, b, body)) report.patrolLoops = false;
        hazards.push({ a, b, reach: Math.max(body, sight) });
      }
    }
    if (!report.patrolLoops) errors.push("Invalid patrol loop or obstructed segment");
    for (const wire of court.tripwires ?? court.bellwires ?? []) {
      if (wire.disabled) continue;
      const a = point(wire.a ?? wire.from ?? [wire.x1, wire.y1]);
      const b = point(wire.b ?? wire.to ?? [wire.x2, wire.y2]);
      if (a && b) hazards.push({ a, b, reach: 0 });
      else errors.push("Malformed bellwire");
    }
    if (errors.length) return;

    // Flood from the exact spawn. Every goal attaches through a checked segment.
    // Undirected edges permit a return to spawn between required pickups.
    const columns = 48;
    const rows = 48;
    const dx = (width - 2 * radius) / columns;
    const dy = (height - 2 * radius) / rows;
    const grid = Array.from({ length: rows * columns }, (_, i) => ({
      x: left + radius + (i % columns + 0.5) * dx,
      y: top + radius + (Math.floor(i / columns) + 0.5) * dy
    }));
    function solve(ghost) {
      const safe = (a, b) => clear(a, b, radius) && (!ghost || hazards.every(h =>
        separation(a, b, h.a, h.b) > radius + h.reach));
      const remaining = goals.filter(goal => !safe(start, goal));
      const visited = new Uint8Array(grid.length);
      const queue = [];
      function enqueue(i, origin) {
        if (visited[i] || !safe(origin, grid[i])) return;
        visited[i] = 1;
        queue.push(i);
      }
      const nearby = (a, b) => Math.abs(a.x - b.x) <= dx * 2 && Math.abs(a.y - b.y) <= dy * 2;
      grid.forEach((p, i) => {
        if (nearby(start, p)) enqueue(i, start);
      });
      for (let head = 0; head < queue.length && remaining.length; head++) {
        const i = queue[head];
        const p = grid[i];
        for (let k = remaining.length - 1; k >= 0; k--) {
          if (nearby(p, remaining[k]) && safe(p, remaining[k])) remaining.splice(k, 1);
        }
        if (i % columns) enqueue(i - 1, p);
        if (i % columns < columns - 1) enqueue(i + 1, p);
        if (i >= columns) enqueue(i - columns, p);
        if (i + columns < grid.length) enqueue(i + columns, p);
      }
      return remaining.length === 0;
    }
    report.reachable = solve(false);
    report.ghostSolvable = report.reachable && (!hazards.length || solve(true));
    if (!report.reachable) errors.push("No structural route found on the clearance grid");
    else if (!report.ghostSolvable) errors.push("No time-independent ghost route verified");
  }

  if (rooms.length !== 72) issues.push("Expected 72 courts, received " + rooms.length);
  rooms.forEach((entry, index) => {
    const court = entry?.court ?? entry;
    const wing = entry?.wingIndex ?? court?.wingIndex ?? Math.floor(index / 12);
    const report = {
      index, wing, id: court?.id ?? index, errors: [],
      reachable: false, ghostSolvable: false, pillarClearance: false, patrolLoops: false
    };
    try {
      inspect(court, report);
    } catch (error) {
      report.errors.push("Invalid court data: " + error.message);
    }
    const group = Number.isInteger(wing) && wings[wing];
    if (!group) report.errors.push("Invalid wing index");
    report.ok = !report.errors.length;
    if (group) {
      group.checked++;
      group.reachable += Number(report.reachable);
      group.ghost += Number(report.ghostSolvable);
      group.passed += Number(report.ok);
    }
    results.push(report);
    for (const error of report.errors) issues.push("Court " + index + ": " + error);
  });
  for (const wing of wings) {
    if (wing.checked !== 12) issues.push("Incomplete wing " + wing.index);
  }
  const passed = results.filter(result => result.ok).length;
  return { ok: !issues.length, checked: results.length, passed, failed: results.length - passed,
    wings, results, issues };
}
