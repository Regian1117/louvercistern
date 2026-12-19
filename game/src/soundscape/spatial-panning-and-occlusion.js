export function computeSpatialPanAndOcclusion(listener, source, walls) {
  // Pure control-rate calculation. Distances use map units, angles use
  // radians clockwise from east on a canvas with positive Y pointing down.
  // The caller can smooth the returned linear gains on its own audio clock.
  const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
  const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
  const unit = value => clamp(value, 0, 1);
  const positive = (value, fallback) =>
    Number.isFinite(value) && value > 0 ? value : fallback;
  const amplitude = db => Math.pow(10, db / 20);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = value => {
    const t = unit(value);
    return t * t * (3 - 2 * t);
  };
  const ear = listener ?? {};
  const emitter = source ?? {};
  const tile = positive(ear.tileSize, positive(emitter.tileSize, 48));
  const epsilon = tile * 1e-7;
  const origin = ear.position ?? ear;
  const target = emitter.position ?? emitter;
  const x = finite(origin.x, 0);
  const y = finite(origin.y, 0);
  const dx = finite(target.x, x) - x;
  const dy = finite(target.y, y) - y;
  const dz = finite(target.z, 0) - finite(origin.z, 0);
  const planar = Math.hypot(dx, dy);
  const distance = Math.hypot(planar, dz);
  const reference = positive(emitter.refDistance, tile * 1.65);
  const limit = Math.max(reference + epsilon, positive(emitter.maxDistance, tile * 21));
  const rolloff = clamp(finite(emitter.rolloff, 1.1), 0, 8);
  const volume = clamp(finite(emitter.volume, 1), 0, 4);

  // Distance is flat inside the reference radius. Fade the last part of
  // the audible range smoothly so culling never produces a gain step.
  function distanceEnvelope() {
    if (distance <= reference) return 1;
    if (distance >= limit) return 0;
    const excess = distance - reference;
    const inverse = reference / (reference + rolloff * excess);
    const fadeStart = lerp(reference, limit, .76);
    return inverse * (1 - smooth((distance - fadeStart) / (limit - fadeStart)));
  }

  function orientation() {
    const vector = ear.forward;
    const vx = finite(vector?.x, 0);
    const vy = finite(vector?.y, 0);
    const length = Math.hypot(vx, vy);
    if (length > 1e-8) return [vx / length, vy / length];
    const angle = finite(ear.angle, finite(ear.heading, -Math.PI / 2));
    return [Math.cos(angle), Math.sin(angle)];
  }

  const [forwardX, forwardY] = orientation();
  const lateral = forwardX * dy - forwardY * dx;
  const longitudinal = forwardX * dx + forwardY * dy;
  const bearing = planar > epsilon ? Math.atan2(lateral, longitudinal) : 0;
  const spread = unit(finite(emitter.spread, 0));
  const stereoWidth = unit(finite(ear.stereoWidth, 1));
  const nearRadius = positive(emitter.panRadius, tile * .72);
  const direction = lateral / Math.max(distance, nearRadius);
  const behind = Math.max(0, -longitudinal / Math.max(distance, nearRadius));

  // Each solid contributes a loss on entry and a smaller loss per tile.
  // The final column controls how quickly the high frequencies disappear.
  function materialProfile(wall) {
    switch (wall.material ?? wall.type) {
      case 'curtain': return [1.5, .8, .18];
      case 'foliage': return [1, 1.3, .16];
      case 'grate': return [2, .6, .22];
      case 'glass': return [4.2, 1.8, .38];
      case 'wood': return [5.2, 2.1, .52];
      case 'door': return [6.1, 2.4, .59];
      case 'metal': return [9.3, 3.1, .68];
      case 'brick': return [7.5, 3.5, .66];
      case 'stone': return [8.4, 3.8, .72];
      default: return [7, 3, .63];
    }
  }

  // Clip the ear-to-emitter segment against open slabs. A ray that just
  // grazes a corner or travels along a face has no path inside the wall.
  function clipBox(wall) {
    const ax = wall.x ?? wall.left ?? wall.minX;
    const ay = wall.y ?? wall.top ?? wall.minY;
    const bx = wall.right ?? wall.maxX ?? (ax + (wall.w ?? wall.width));
    const by = wall.bottom ?? wall.maxY ?? (ay + (wall.h ?? wall.height));
    if (![ax, ay, bx, by].every(Number.isFinite)) return null;
    let enter = 0;
    let leave = 1;

    function slab(start, delta, a, b) {
      const low = Math.min(a, b);
      const high = Math.max(a, b);
      if (high - low <= epsilon) return false;
      if (Math.abs(delta) <= epsilon) {
        return start > low + epsilon && start < high - epsilon;
      }
      const t0 = (low - start) / delta;
      const t1 = (high - start) / delta;
      enter = Math.max(enter, Math.min(t0, t1));
      leave = Math.min(leave, Math.max(t0, t1));
      return leave > enter;
    }

    if (!slab(x, dx, ax, bx)) return null;
    if (!slab(y, dy, ay, by)) return null;
    if (Number.isFinite(wall.minZ) && Number.isFinite(wall.maxZ)) {
      if (!slab(finite(origin.z, 0), dz, wall.minZ, wall.maxZ)) return null;
    }
    if ((leave - enter) * distance <= epsilon) return null;
    return [enter, leave];
  }

  // Thin partitions may instead be supplied as two endpoints. Convert
  // physical thickness to ray length, with a cap for shallow incidence.
  function clipPartition(wall) {
    const ax = wall.a?.x ?? wall.x1;
    const ay = wall.a?.y ?? wall.y1;
    const bx = wall.b?.x ?? wall.x2;
    const by = wall.b?.y ?? wall.y2;
    if (![ax, ay, bx, by].every(Number.isFinite)) return null;
    const ux = bx - ax;
    const uy = by - ay;
    const length = Math.hypot(ux, uy);
    const determinant = dx * uy - dy * ux;
    if (length <= epsilon || Math.abs(determinant) <= epsilon * length) return null;
    const t = ((ax - x) * uy - (ay - y) * ux) / determinant;
    const u = ((ax - x) * dy - (ay - y) * dx) / determinant;
    if (t <= 0 || t >= 1 || u < 0 || u > 1) return null;
    const incidence = Math.abs(determinant) / (planar * length);
    const depth = positive(wall.thickness, tile * .15);
    const radius = depth / (2 * planar * Math.max(.25, incidence));
    return [Math.max(0, t - radius), Math.min(1, t + radius)];
  }

  const events = [];
  const geometry = walls?.walls ?? walls ?? [];
  if (planar > epsilon && typeof geometry[Symbol.iterator] === 'function') {
    for (const wall of geometry) {
      if (!wall || wall.open === true || wall.enabled === false) continue;
      if (wall.blocksSound === false || wall.acoustic === false) continue;
      const opacity = unit(finite(wall.soundOpacity, 1)) *
        (1 - unit(finite(wall.openFraction, 0)));
      if (opacity === 0) continue;
      const interval = wall.a || wall.x1 != null ? clipPartition(wall) : clipBox(wall);
      if (!interval) continue;
      const [entry, density, damping] = materialProfile(wall);
      const medium = {
        entry: opacity * clamp(finite(wall.lossDb, entry), 0, 80),
        density: opacity * clamp(finite(wall.lossPerTile, density), 0, 60),
        damping: opacity * unit(finite(wall.damping, damping)),
      };
      events.push({ t: interval[0], add: true, medium });
      events.push({ t: interval[1], add: false, medium });
    }
  }

  // Sweep the interval endpoints, charging one entry loss for each
  // contiguous barrier. Overlapping colliders use the strongest material
  // at that position. A seam between two stone tiles remains inaudible.
  events.sort((a, b) => a.t - b.t);
  const active = new Set();
  let last = 0;
  let thickness = 0;
  let wallCount = 0;
  let lossDb = 0;
  let absorption = 0;
  let entryLoss = 0;
  let entryDamping = 0;
  let inside = false;

  for (const event of events) {
    const span = (event.t - last) * distance;
    if (span > epsilon && active.size) {
      if (!inside) {
        wallCount++;
        inside = true;
      }
      let density = 0;
      let damping = 0;
      for (const medium of active) {
        entryLoss = Math.max(entryLoss, medium.entry);
        entryDamping = Math.max(entryDamping, medium.damping);
        density = Math.max(density, medium.density);
        damping = Math.max(damping, medium.damping);
      }
      thickness += span;
      lossDb += density * span / tile;
      absorption += damping * .58 * span / tile;
    } else if (span > epsilon && inside) {
      lossDb += entryLoss;
      absorption += entryDamping;
      entryLoss = 0;
      entryDamping = 0;
      inside = false;
    }
    if (event.add) active.add(event.medium);
    else active.delete(event.medium);
    last = event.t;
  }
  lossDb += entryLoss;
  absorption += entryDamping;

  const distanceGain = distanceEnvelope();
  const wallGain = amplitude(-Math.min(80, lossDb));
  const occlusion = 1 - Math.exp(-absorption);
  const pan = clamp(direction * stereoWidth * (1 - spread) * (1 - .48 * occlusion), -1, 1);
  const maxHz = Math.min(20000, positive(ear.sampleRate, 48000) * .47);
  const minHz = Math.min(440, maxHz);
  const air = Math.max(0, distance - reference) / tile;
  const cutoff = clamp(maxHz * Math.exp(-.026 * air - .32 * behind - 1.86 * absorption),
    minHz, maxHz);

  function surfaceName(object) {
    const surface = object.surface ?? object.terrain ?? object.material;
    return String(surface?.type ?? surface ?? '').toLowerCase();
  }

  function wetness(object) {
    const room = object.room ?? object.zone ?? object.ambience;
    const name = String(room?.type ?? room?.name ?? room ?? '').toLowerCase();
    if (Number.isFinite(object.cistern)) return unit(object.cistern);
    if (object.cistern === true || object.inCistern || name.includes('cistern')) return 1;
    if (surfaceName(object) === 'water') return .76;
    if (name === 'vault') return .48;
    return 0;
  }

  const gravel = surfaceName(emitter) === 'gravel' || emitter.onGravel === true;
  const gravelDb = gravel ? clamp(finite(emitter.gravelBoostDb, 4.35), 0, 12) : 0;
  const gravelBoost = amplitude(gravelDb);
  const cistern = .56 * wetness(emitter) + .44 * wetness(ear);
  const dry = volume * gravelBoost * distanceGain;
  const gain = dry * wallGain * amplitude(-1.65 * behind);
  // Send is a parallel gain applied to the original source signal.
  // Reflections lose less energy through a partition than the direct ray.
  const send = .035 + .32 * cistern + .12 * smooth(distance / limit);
  const reverbSend = unit(dry * send * Math.sqrt(wallGain));
  const stereoAngle = (pan + 1) * Math.PI / 4;

  return {
    distance, bearing, pan, distanceGain, wallGain, gain,
    leftGain: gain * Math.cos(stereoAngle),
    rightGain: gain * Math.sin(stereoAngle),
    wallCount, thickness, lossDb, occlusion, occluded: wallCount > 0,
    cutoff, lowpassHz: cutoff, lowpassCutoff: cutoff,
    gravelBoost, gravelDb, cistern, reverbSend,
    audible: gain > .0001 || reverbSend > .0001,
  };
}
