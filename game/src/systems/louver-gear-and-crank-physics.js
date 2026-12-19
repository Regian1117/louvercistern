export function evaluateLouverGearKinematics(state, dt) {
  // World distances use map units. Angles are radians and timers use seconds.
  // Each louver owns its shaft state. Shared cranks distribute available torque.
  const number = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  const positive = (v, fallback) => Math.max(0, number(v, fallback));
  const seconds = clamp(number(dt), 0, 5);
  const player = state.player;
  const input = state.input ?? {};
  const louvers = state.louvers ?? [];
  const cranks = state.cranks ?? [];
  const keeper = state.keeper;
  const light = state.light ?? {};
  const shadows = [];
  const events = [];
  const drives = new Map();
  const epsilon = 1e-7;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const world = state.bounds ?? {};
  const left = number(world.x, 0);
  const top = number(world.y, 0);
  const right = left + positive(world.width, number(state.width, Infinity));
  const bottom = top + positive(world.height, number(state.height, Infinity));

  // A held handle is exclusive even where two interaction circles overlap.
  let selected = null;
  let nearest = Infinity;
  for (const crank of cranks) {
    const drive = { crank, shafts: [], work: 0, resistance: 0 };
    drives.set(crank.id ?? crank, drive);
    crank.active = false;
    crank.torque = 0;
    if (!player || crank.locked || crank.disabled) continue;
    if (input.crankId != null && input.crankId !== crank.id) continue;
    const d = distance(player, crank);
    if (d <= positive(crank.radius, 38) && d < nearest) {
      nearest = d;
      selected = drive;
    }
  }
  for (const shaft of louvers) {
    const drive = drives.get(shaft.crankId ?? shaft.crank);
    if (drive && !shaft.disconnected) drive.shafts.push(shaft);
  }
  const effort = clamp(number(input.crank, input.interact ? 1 : 0), -1, 1);
  if (selected && effort && !player.stunned && !player.captured) {
    const crank = selected.crank;
    const force = positive(player.crankForce, 36);
    const lever = positive(crank.lever, 0.35);
    const limit = positive(crank.maxTorque, 18);
    crank.active = true;
    crank.torque = clamp(force * lever * effort, -limit, limit);
  }

  function configure(shaft) {
    const a = number(shaft.minAngle, -Math.PI / 2);
    const b = number(shaft.maxAngle, Math.PI / 2);
    const min = Math.min(a, b);
    const max = Math.max(a, b);
    const home = clamp(number(shaft.homeAngle), min, max);
    const drive = shaft.disconnected ? null : drives.get(shaft.crankId ?? shaft.crank);
    const ratio = Math.max(0.01, positive(shaft.gearRatio, 3));
    const direction = shaft.reversed ? -1 : 1;
    const efficiency = clamp(number(shaft.efficiency, 0.86), 0, 1);
    const engaged = Boolean(drive?.crank.active);
    const torque = engaged
      ? drive.crank.torque * direction * ratio * efficiency / drive.shafts.length
      : 0;
    const delay = positive(shaft.resetDelay, positive(keeper?.resetDelay, 12));
    shaft.angle = clamp(number(shaft.angle, home), min, max);
    shaft.velocity = number(shaft.velocity);
    shaft.resetRemaining = positive(shaft.resetRemaining, delay);
    shaft.torque = torque;
    shaft.engaged = engaged;
    return { min, max, home, drive, ratio, direction, torque, delay, engaged };
  }

  function updateKeeper(shaft, gear, h) {
    const offset = gear.home - shaft.angle;
    const settled = Math.abs(offset) < 0.001 && Math.abs(shaft.velocity) < 0.012;
    if (gear.engaged || settled) {
      if (settled && shaft.resetting && !gear.engaged) {
        events.push({ type: 'louver-restored', id: shaft.id });
        shaft.angle = gear.home;
        shaft.velocity = 0;
      }
      shaft.resetting = false;
      shaft.resetRemaining = gear.delay;
      return 0;
    }
    if (keeper?.disabled || keeper?.stunned || shaft.manualOnly) return 0;
    if (shaft.requiresKeeperNearby && (!keeper ||
        distance(keeper, gear.drive?.crank ?? shaft) > positive(shaft.keeperReach, 48))) {
      return 0;
    }
    shaft.resetRemaining = Math.max(0, shaft.resetRemaining - h);
    if (shaft.resetRemaining > 0) return 0;
    if (!shaft.resetting) {
      shaft.resetting = true;
      events.push({ type: 'keeper-reset', id: shaft.id });
    }
    // Critical damping keeps the return stroke quiet at the home stop.
    const inertia = Math.max(0.05, positive(shaft.inertia, 2));
    const spring = positive(shaft.returnSpring, 48);
    const damping = 2 * Math.sqrt(inertia * spring);
    const limit = positive(shaft.returnTorque, 24);
    return clamp(offset * spring - damping * shaft.velocity, -limit, limit);
  }

  function integrate(shaft, gear, h) {
    if (shaft.jammed || shaft.locked) {
      shaft.velocity = 0;
      return;
    }
    const restoring = updateKeeper(shaft, gear, h);
    const torque = gear.torque + restoring;
    const inertia = Math.max(0.05, positive(shaft.inertia, 2));
    const drag = positive(shaft.drag, 5);
    const friction = shaft.resetting ? 0 : positive(shaft.friction, 2.4);
    const speed = positive(shaft.maxSpeed, 1.25);
    const free = (shaft.velocity + torque * h / inertia) / (1 + drag * h / inertia);
    const magnitude = Math.max(0, Math.abs(free) - friction * h / inertia);
    shaft.velocity = Math.sign(free) * Math.min(speed, magnitude);
    const old = shaft.angle;
    const next = old + h * shaft.velocity;
    shaft.angle = clamp(next, gear.min, gear.max);
    if (next !== shaft.angle) {
      if (!shaft.atStop && Math.abs(shaft.velocity) > 0.08) {
        events.push({ type: 'louver-stop', id: shaft.id, speed: Math.abs(shaft.velocity) });
      }
      shaft.velocity = 0;
    }
    shaft.atStop = shaft.angle === gear.min || shaft.angle === gear.max;
    if (gear.drive) {
      const stroke = (shaft.angle - old) * gear.ratio * gear.direction;
      gear.drive.work += stroke / gear.drive.shafts.length;
    }
  }

  // Clip the projected blade polygon before computing its broad-phase bounds.
  function clip(points, axis, edge, sign) {
    if (!points.length || !Number.isFinite(edge)) return points;
    const result = [];
    let prev = points[points.length - 1];
    for (const point of points) {
      const inside = sign * (point[axis] - edge) >= 0;
      const wasInside = sign * (prev[axis] - edge) >= 0;
      if (inside !== wasInside) {
        const t = (edge - prev[axis]) / (point[axis] - prev[axis]);
        result.push({
          x: prev.x + t * (point.x - prev.x),
          y: prev.y + t * (point.y - prev.y)
        });
      }
      if (inside) result.push(point);
      prev = point;
    }
    return result;
  }

  function covers(points, p) {
    let winding = 0;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      const side = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
      if (Math.abs(side) <= epsilon) continue;
      if (winding && winding !== Math.sign(side)) return false;
      winding = Math.sign(side);
    }
    return winding !== 0;
  }

  function project(shaft) {
    const heading = number(shaft.heading);
    const ux = Math.cos(heading);
    const uy = Math.sin(heading);
    const tilt = shaft.angle;
    const count = clamp(Math.floor(number(shaft.blades, 1)), 1, 64);
    const pitch = positive(shaft.pitch, 22);
    const length = positive(shaft.length, 120) / 2;
    const width = positive(shaft.bladeWidth, 28) / 2;
    const height = positive(shaft.heightAboveFloor, 54);
    const dz = Math.max(0.05, Math.abs(number(light.dz, 1)));
    const sx = clamp(number(light.dx, 0.45) / dz, -12, 12);
    const sy = clamp(number(light.dy, 0.8) / dz, -12, 12);
    const vx = width * (-uy * Math.cos(tilt) + sx * Math.sin(tilt));
    const vy = width * (ux * Math.cos(tilt) + sy * Math.sin(tilt));
    shaft.shadows = [];
    if (shaft.broken || Math.abs(ux * vy - uy * vx) * length < epsilon) return;
    for (let i = 0; i < count; i++) {
      const offset = pitch * (i - (count - 1) / 2);
      const cx = number(shaft.x) - uy * offset + sx * height;
      const cy = number(shaft.y) + ux * offset + sy * height;
      let points = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b]) => ({
        x: cx + a * length * ux + b * vx,
        y: cy + a * length * uy + b * vy
      }));
      points = clip(points, 'x', left, 1);
      points = clip(points, 'x', right, -1);
      points = clip(points, 'y', top, 1);
      points = clip(points, 'y', bottom, -1);
      if (points.length < 3) continue;
      const xs = points.map(p => p.x);
      const ys = points.map(p => p.y);
      const shadow = {
        id: shaft.id, blade: i, points,
        minX: Math.min(...xs), maxX: Math.max(...xs),
        minY: Math.min(...ys), maxY: Math.max(...ys),
        opacity: clamp(number(shaft.opacity, 0.88), 0, 1)
      };
      if (shadow.maxX <= shadow.minX || shadow.maxY <= shadow.minY) continue;
      shadows.push(shadow);
      shaft.shadows.push(shadow);
    }
  }

  const steps = Math.max(1, Math.ceil(seconds * 120));
  let countdown = Infinity;
  for (const shaft of louvers) {
    const gear = configure(shaft);
    for (let i = 0; i < steps; i++) integrate(shaft, gear, seconds / steps);
    if (!gear.engaged && !shaft.manualOnly && Math.abs(shaft.angle - gear.home) > 0.001) {
      countdown = Math.min(countdown, shaft.resetRemaining);
    }
    if (gear.drive && (shaft.jammed || shaft.locked || shaft.atStop)) {
      gear.drive.resistance += Math.abs(gear.torque) / gear.ratio;
    }
    project(shaft);
  }
  for (const { crank, work, resistance } of drives.values()) {
    crank.angle = number(crank.angle) + work;
    crank.speed = seconds ? work / seconds : 0;
    crank.resistance = resistance;
  }
  let shade = 0;
  if (player) {
    for (const shadow of shadows) {
      if (player.x < shadow.minX || player.x > shadow.maxX ||
          player.y < shadow.minY || player.y > shadow.maxY) continue;
      if (covers(shadow.points, player)) shade = Math.max(shade, shadow.opacity);
    }
    player.louverShade = shade;
  }
  state.louverShadows = shadows;
  state.keeperResetRemaining = Number.isFinite(countdown) ? countdown : null;
  return { shadows, shade, events, crank: selected?.crank ?? null, countdown: state.keeperResetRemaining };
}
