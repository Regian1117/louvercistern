export function stepGlassOwlTurretOptics(state, owl, dt) {
  // Angles are radians. state.time is the end of the frame in seconds.
  // The mount is fixed; angle is the current world bearing of the lens.
  const spec = owl.spec ?? getWardenArchetypeSpec('glass-owl');
  const finite = Number.isFinite;
  const number = (value, fallback = 0) => finite(value) ? value : fallback;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const unit = value => clamp(value, 0, 1);
  const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
  const tau = 2 * Math.PI;
  const modulo = (a, b) => ((a % b) + b) % b;
  const smooth = t => unit(t) ** 2 * (3 - 2 * unit(t));
  const valid = p => finite(p?.x) && finite(p?.y);
  const bearing = p => Math.atan2(p.y - owl.y, p.x - owl.x);
  const distance = p => Math.hypot(p.x - owl.x, p.y - owl.y);
  const elapsed = Math.max(0, number(dt));
  const end = number(state.time, number(owl.optics?.time) + elapsed);
  const start = end - elapsed;
  const base = number(owl.baseAngle, number(owl.optics?.baseAngle, number(owl.angle)));
  const arc = clamp(number(owl.sweepArc, Math.PI * 0.82), 0, tau);
  const limit = arc / 2;
  const period = Math.max(0.1, number(owl.sweepPeriod, 5.6));
  const phase = number(owl.sweepPhase);
  const maxTurn = Math.max(0, number(owl.turnRate, spec.turnRate));
  const range = Math.max(0, number(owl.range, spec.vision.range));
  const aperture = clamp(number(owl.fov, spec.vision.fov), 0, tau);
  const blinkPeriod = Math.max(0.15, number(owl.blinkPeriod, 3.8));
  const blinkDuration = clamp(number(owl.blinkDuration, 0.38), 0, blinkPeriod);
  const blinkOffset = number(owl.blinkOffset, blinkPeriod * 0.31);
  const focusDuration = Math.max(0, number(owl.chimeDuration, 1.85));
  const hearing = Math.max(0, number(owl.chimeRadius, spec.hearing.chime));
  const threshold = spec.alert.alarm;
  const initial = limit * Math.sin(phase + tau * start / period);
  const lens = owl.optics ??= {
    time: start,
    baseAngle: base,
    offset: finite(owl.angle) ? clamp(wrap(owl.angle - base), -limit, limit) : initial,
    angle: base + initial,
    mode: 'sweep',
    shutter: 1,
    blinking: false,
    focus: null,
    focusUntil: start,
    refractoryUntil: start,
    heard: [],
    exposure: unit(number(owl.alert)),
    holdUntil: start,
    lastSeen: null,
    lastSeenAt: null,
    alarm: false,
    alarmStarted: false,
    alarmEnded: false,
    visible: false,
    transmission: 1,
    gain: 0,
    beam: [],
  };
  lens.alarmStarted = false;
  lens.alarmEnded = false;
  lens.baseAngle = base;

  // A shutter closes over the first quarter, stays seated, then opens
  // slightly more slowly. Both the rendered cone and gain use this value.
  function shutterAt(time) {
    if (owl.disabled || owl.shutterClosed) return 0;
    const local = modulo(time + blinkOffset, blinkPeriod);
    if (blinkDuration === 0 || local >= blinkDuration) return 1;
    const fraction = local / blinkDuration;
    if (fraction < 0.25) return 1 - smooth(fraction / 0.25);
    if (fraction < 0.64) return 0;
    return smooth((fraction - 0.64) / 0.36);
  }

  // Integrate optical depth through the actual chord inside each circular
  // mist patch. A patch behind the target contributes no attenuation.
  const patches = Array.isArray(state.mist) ? state.mist : state.mistZones ?? [];
  const ambient = unit(number(state.mist, number(state.mistDensity)));
  function transmission(to, length) {
    if (length <= 0) return 1;
    const dx = (to.x - owl.x) / length;
    const dy = (to.y - owl.y) / length;
    let depth = ambient * length / 105;
    for (const patch of patches) {
      if (!valid(patch)) continue;
      const radius = number(patch.radius, number(patch.r));
      if (radius <= 0) continue;
      const x = patch.x - owl.x;
      const y = patch.y - owl.y;
      const projection = x * dx + y * dy;
      const perpendicular = x * dy - y * dx;
      const square = radius * radius - perpendicular * perpendicular;
      if (square <= 0) continue;
      const half = Math.sqrt(square);
      const enter = Math.max(0, projection - half);
      const exit = Math.min(length, projection + half);
      if (exit <= enter) continue;
      if (patch.opaque) return 0;
      depth += (exit - enter) * Math.max(0, number(patch.density, 1)) / 54;
    }
    if (typeof state.mistAt === 'function') {
      const count = Math.max(1, Math.ceil(length / 8));
      const step = length / count;
      for (let i = 0; i < count; i++) {
        const along = (i + 0.5) * step;
        const density = state.mistAt(owl.x + dx * along, owl.y + dy * along);
        depth += Math.max(0, number(density)) * step / 54;
      }
    }
    return Math.exp(-depth);
  }

  // Consume each sound once even if the same event array persists for
  // several frames. Signals beyond the stops still pull the lens to a stop.
  const sounds = [];
  for (const sound of state.chimes ?? []) {
    if (!valid(sound) || sound.active === false) continue;
    const time = number(sound.time, start);
    const key = JSON.stringify([sound.id ?? [sound.x, sound.y], sound.time ?? null]);
    if (time > end || time < start - 0.65 || lens.heard.includes(key)) continue;
    const radius = hearing * Math.max(0, number(sound.volume, 1));
    const gap = distance(sound);
    if (radius <= gap) continue;
    const strength = (1 - gap / radius) * spec.hearing.curiosity;
    sounds.push({ key, time, strength, offset: wrap(bearing(sound) - base) });
  }

  function listen(now) {
    if (lens.focus && now >= lens.focusUntil) lens.focus = null;
    let chosen = null;
    for (const sound of sounds) {
      if (sound.time > now || sound.used) continue;
      sound.used = true;
      lens.heard.push(sound.key);
      if (lens.heard.length > 96) lens.heard.shift();
      if (owl.disabled || lens.alarm || now < lens.refractoryUntil) continue;
      if (!chosen || sound.strength > chosen.strength) chosen = sound;
    }
    if (!chosen || focusDuration <= 0) return;
    lens.focus = clamp(chosen.offset, -limit, limit);
    lens.focusUntil = now + focusDuration * (0.6 + 0.4 * unit(chosen.strength));
    lens.refractoryUntil = lens.focusUntil + 0.65;
  }

  function aim(now, seconds) {
    const sweep = limit * Math.sin(phase + tau * now / period);
    let target = sweep;
    lens.mode = 'sweep';
    if (owl.disabled) {
      lens.mode = 'disabled';
      target = lens.offset;
      lens.focus = null;
    } else if (lens.focus != null) {
      lens.mode = 'chime';
      target = lens.focus;
    } else if (lens.lastSeen && now - lens.lastSeenAt < 0.62
      && lens.exposure >= spec.alert.suspicious) {
      lens.mode = 'track';
      target = clamp(wrap(bearing(lens.lastSeen) - base), -limit, limit);
    } else if (Math.abs(sweep - lens.offset) > 0.08) {
      lens.mode = 'return';
    }
    const travel = maxTurn * seconds;
    lens.offset = clamp(lens.offset + clamp(target - lens.offset, -travel, travel), -limit, limit);
    lens.angle = wrap(base + lens.offset);
    lens.shutter = shutterAt(now);
    lens.blinking = lens.shutter < 1 && !owl.disabled;
    lens.halfAngle = aperture * 0.5 * Math.sqrt(lens.shutter);
    lens.sweepAngle = wrap(base + sweep);
  }

  function observe(now) {
    lens.visible = false;
    lens.transmission = 0;
    lens.gain = 0;
    const player = state.player;
    if (!valid(player) || player.hidden || lens.halfAngle <= 0 || range <= 0) return;
    const gap = distance(player);
    const error = gap === 0 ? 0 : Math.abs(wrap(bearing(player) - lens.angle));
    if (gap >= range || error >= lens.halfAngle) return;
    if (state.hasLineOfSight?.(owl, player) === false) return;
    if (state.raycastDistance?.(owl, bearing(player), gap) < gap - 0.001) return;
    lens.transmission = transmission(player, gap);
    if (lens.transmission < 0.08) return;
    const light = unit(number(player.light, 1));
    const visibility = unit(number(player.visibility, 1));
    const gain = spec.vision.gain(gap * spec.vision.range / range,
      error * spec.vision.fov / (2 * lens.halfAngle), light);
    lens.gain = gain * visibility * lens.transmission * lens.shutter;
    if (lens.gain < 0.015) return;
    lens.visible = true;
    lens.lastSeen = { x: player.x, y: player.y };
    lens.lastSeenAt = now;
    lens.holdUntil = now + spec.alert.hold;
  }

  function integrate(now, seconds) {
    if (lens.visible) {
      lens.exposure = unit(lens.exposure + lens.gain * seconds);
    } else {
      const quiet = clamp(now - lens.holdUntil, 0, seconds);
      lens.exposure = unit(lens.exposure - quiet * spec.alert.decay);
    }
    if (!lens.alarm && lens.exposure >= threshold) {
      lens.alarm = true;
      lens.alarmStarted = true;
      lens.focus = null;
    } else if (lens.alarm && lens.exposure < spec.alert.suspicious) {
      lens.alarm = false;
      lens.alarmEnded = true;
    }
    if (lens.lastSeen && now - lens.lastSeenAt > spec.alert.memory) {
      lens.lastSeen = null;
      lens.lastSeenAt = null;
    }
  }

  const steps = Math.max(1, Math.ceil(elapsed * 90));
  const seconds = elapsed / steps;
  for (let i = 1; i <= steps; i++) {
    const now = start + i * seconds;
    listen(now);
    aim(now, seconds);
    observe(now);
    integrate(now, seconds);
  }

  // Ordered fan vertices for the renderer. A raycast returns the distance
  // to the first solid obstacle, or the supplied maximum on a miss.
  lens.beam.length = 0;
  if (lens.halfAngle > 0 && range > 0) {
    const segments = Math.max(4, Math.ceil(lens.halfAngle * 32));
    for (let i = 0; i <= segments; i++) {
      const fraction = i * 2 / segments - 1;
      const angle = lens.angle + fraction * lens.halfAngle;
      const hit = state.raycastDistance?.(owl, angle, range);
      const length = clamp(number(hit, range), 0, range);
      const vertex = {
        x: owl.x + Math.cos(angle) * length,
        y: owl.y + Math.sin(angle) * length,
      };
      vertex.alpha = transmission(vertex, length) * lens.shutter * (1 - fraction ** 4);
      lens.beam.push(vertex);
    }
  }
  lens.time = end;
  owl.angle = lens.angle;
  owl.alert = lens.exposure;
  return lens;
}

import { getWardenArchetypeSpec } from './warden-archetypes-dossier.js';
