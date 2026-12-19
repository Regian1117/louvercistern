export function evaluateAcousticSurfaceRipple(state, x, y, stance) {
  // Call once per footfall. Surface gain scales the audible radius, while
  // echoes are delayed reflections of the same step, never additional steps.
  const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const positive = (v, fallback) => Math.max(0, finite(v, fallback));
  const unit = v => clamp(v, 0, 1);
  const valid = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
  const source = { x, y };
  if (!valid(source)) throw new TypeError('A footfall requires finite world coordinates');
  const settings = state.acoustics ?? {};
  const time = finite(state.time);
  const epsilon = 1e-8;
  const profiles = {
    travertine: { gain: 1, echo: 0.32, delay: 0.11, decay: 0.44, pitch: 1 },
    gravel: { gain: 2, echo: 0.64, delay: 0.14, decay: 0.62, pitch: 1.24 },
    'wet-coping': { gain: 1.45, echo: 0.43, delay: 0.09, decay: 0.5, pitch: 1.12 },
    moss: { gain: 0.32, echo: 0.04, delay: 0.06, decay: 0.2, pitch: 0.68 }
  };
  const stances = {
    idle: 0, still: 0, crouch: 0.36, sneak: 0.36,
    walk: 1, run: 1.65, sprint: 2.1, landing: 2.35
  };

  function cross(ax, ay, bx, by) {
    return ax * by - ay * bx;
  }

  function onEdge(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (Math.abs(cross(p.x - a.x, p.y - a.y, dx, dy)) >
        epsilon * Math.max(1, Math.hypot(dx, dy))) return false;
    return p.x >= Math.min(a.x, b.x) - epsilon &&
      p.x <= Math.max(a.x, b.x) + epsilon &&
      p.y >= Math.min(a.y, b.y) - epsilon &&
      p.y <= Math.max(a.y, b.y) + epsilon;
  }

  function contains(points, p) {
    let inside = false;
    let prev = points[points.length - 1];
    for (const next of points) {
      if (onEdge(p, prev, next)) return true;
      if ((prev.y > p.y) !== (next.y > p.y)) {
        const fraction = (p.y - prev.y) / (next.y - prev.y);
        if (p.x < prev.x + fraction * (next.x - prev.x)) inside = !inside;
      }
      prev = next;
    }
    return inside;
  }

  function rectangle(shape) {
    if (!valid(shape)) return null;
    const width = finite(shape.width, shape.w);
    const height = finite(shape.height, shape.h);
    if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
    const right = shape.x + width;
    const bottom = shape.y + height;
    return [
      { x: shape.x, y: shape.y }, { x: right, y: shape.y },
      { x: right, y: bottom }, { x: shape.x, y: bottom }
    ];
  }

  function matches(surface) {
    if (surface.disabled) return false;
    if (valid(surface) && Number.isFinite(surface.radius)) {
      return Math.hypot(x - surface.x, y - surface.y) <= surface.radius;
    }
    const polygon = surface.points ?? rectangle(surface);
    return polygon?.length >= 3 && polygon.every(valid) && contains(polygon, source);
  }

  let tile = null;
  for (const surface of state.surfaces ?? []) {
    if (tile && finite(surface.priority) < finite(tile.priority)) continue;
    if (matches(surface)) tile = surface;
  }
  const raw = tile?.material ?? tile?.type ?? settings.defaultSurface ?? 'travertine';
  const material = String(raw).replace(/wetCoping/g, 'wet-coping')
    .toLowerCase().replace(/[ _]+/g, '-');
  const profile = Object.hasOwn(profiles, material) ? profiles[material] : profiles.travertine;
  const mode = stance ?? state.player?.stance ?? 'walk';
  const movement = typeof mode === 'number' ? positive(mode, 1) :
    positive(settings.stances?.[mode], finite(stances[mode], 1));
  const gain = positive(tile?.gain, positive(settings.gains?.[material], profile.gain));
  const echo = unit(finite(tile?.echo, profile.echo));
  const radius = positive(settings.stepRadius, 96) * gain * movement *
    positive(state.player?.footstepGain, 1);
  const speed = Math.max(1, positive(settings.waveSpeed, 520));
  const decay = positive(tile?.decay, profile.decay);
  const delay = positive(tile?.echoDelay, profile.delay);

  // Precompute geometry once per emission. A polygon may be concave.
  const barriers = [];
  for (const wall of state.walls ?? []) {
    if (wall.disabled || wall.open === true || wall.soundproof === false && wall.transparentToSound) continue;
    const a = wall.a ?? { x: wall.x1, y: wall.y1 };
    const b = wall.b ?? { x: wall.x2, y: wall.y2 };
    const points = valid(a) && valid(b) ? [a, b] : wall.points ?? rectangle(wall);
    if (!points || points.length < 2 || !points.every(valid)) continue;
    const xs = points.map(p => p.x);
    const ys = points.map(p => p.y);
    const damping = wall.soundproof ? 1 : unit(finite(wall.damping, 0.58));
    const aperture = unit(finite(wall.openFraction));
    barriers.push({
      wall, points,
      left: Math.min(...xs), right: Math.max(...xs),
      top: Math.min(...ys), bottom: Math.max(...ys),
      transmission: 1 - damping * (1 - aperture),
      absorption: positive(wall.absorption, 0.008) * (1 - aperture)
    });
  }

  function intersection(dx, dy, a, b) {
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const divisor = cross(dx, dy, ex, ey);
    if (Math.abs(divisor) < epsilon) return null;
    const t = cross(a.x - x, a.y - y, ex, ey) / divisor;
    const u = cross(a.x - x, a.y - y, dx, dy) / divisor;
    if (u < -epsilon || u > 1 + epsilon || t <= epsilon || t >= 1 - epsilon) return null;
    return t;
  }

  function thickness(points, dx, dy, distance) {
    if (points.length === 2) {
      return intersection(dx, dy, points[0], points[1]) == null ? null : 0;
    }
    const cuts = [0, 1];
    for (let i = 0; i < points.length; i++) {
      const t = intersection(dx, dy, points[i], points[(i + 1) % points.length]);
      if (t != null) cuts.push(t);
    }
    cuts.sort((a, b) => a - b);
    let total = 0;
    for (let i = 1; i < cuts.length; i++) {
      const span = cuts[i] - cuts[i - 1];
      if (span < epsilon) continue;
      const t = cuts[i - 1] + span / 2;
      const midpoint = { x: x + dx * t, y: y + dy * t };
      if (contains(points, midpoint)) total += span;
    }
    return total > 0 ? total * distance : null;
  }

  function sample(listener) {
    const dx = listener.x - x;
    const dy = listener.y - y;
    const distance = Math.hypot(dx, dy);
    const walls = [];
    let transmission = 1;
    for (const barrier of barriers) {
      if (!distance || barrier.right < Math.min(x, listener.x) ||
          barrier.left > Math.max(x, listener.x) ||
          barrier.bottom < Math.min(y, listener.y) ||
          barrier.top > Math.max(y, listener.y)) continue;
      const depth = thickness(barrier.points, dx, dy, distance);
      if (depth == null) continue;
      const factor = barrier.transmission * Math.exp(-depth * barrier.absorption);
      transmission *= factor;
      walls.push({ id: barrier.wall.id, depth, factor });
      if (!transmission) break;
    }
    const sensitivity = positive(listener.hearingGain, 1);
    const range = radius * sensitivity * transmission;
    const direct = range > 0 ? unit(1 - distance / range) * transmission : 0;
    const reflected = range * echo > 0
      ? unit(1 - distance / (range * echo)) * echo * transmission
      : 0;
    const threshold = unit(finite(listener.hearingThreshold, 0.04));
    const arrival = time + distance / speed;
    return {
      id: listener.id, distance, walls, transmission, range,
      direct, reflected, arrival, echoArrival: arrival + delay,
      heard: !listener.deaf && direct > 0 && direct >= threshold,
      heardEcho: !listener.deaf && reflected > 0 && reflected >= threshold
    };
  }

  const listeners = [];
  const events = [];
  const sequence = Math.max(0, Math.floor(finite(state.acousticSequence))) + 1;
  const ripple = {
    id: sequence, x, y, material, stance: mode, gain, radius, speed,
    pitch: positive(tile?.pitch, profile.pitch),
    echoRadius: radius * echo, echoDelay: delay, decay,
    emittedAt: time, expiresAt: time + radius / speed + delay + decay
  };
  if (radius > 0) {
    state.acousticSequence = sequence;
    const guards = new Set(state.guards ?? []);
    if (state.keeper) guards.add(state.keeper);
    for (const guard of guards) {
      if (!valid(guard) || guard.disabled) continue;
      const result = sample(guard);
      listeners.push(result);
      if (!result.heard) continue;
      const sound = {
        type: 'footstep', sourceId: sequence, listenerId: guard.id,
        x, y, material, strength: result.direct, arrival: result.arrival,
        expiresAt: result.arrival + decay
      };
      events.push(sound);
      if (result.heardEcho) {
        events.push({
          ...sound, type: 'footstep-echo', strength: result.reflected,
          arrival: result.echoArrival, expiresAt: result.echoArrival + decay
        });
      }
      // Preserve the strongest still-audible cue when several feet land together.
      const last = guard.lastSound;
      if (!last || last.expiresAt <= time || last.strength <= sound.strength) {
        guard.lastSound = sound;
      }
    }
    events.sort((a, b) => a.arrival - b.arrival);
  }

  function retain(queue, additions, limit) {
    const result = (queue ?? []).filter(item => item.expiresAt >= time);
    result.push(...additions);
    return result.slice(-Math.max(1, Math.floor(limit)));
  }
  state.soundRipples = retain(state.soundRipples, radius ? [ripple] : [],
    positive(settings.maxRipples, 32));
  state.soundEvents = retain(state.soundEvents, events, positive(settings.maxEvents, 128));
  return { ripple, listeners, events, sample };
}
