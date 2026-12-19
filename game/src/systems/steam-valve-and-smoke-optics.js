export function evaluateSteamAndSmokeOcclusion(state, dt) {
  // Dense steam is a growing oriented ellipse. Smoke has a softer radial
  // profile. Both media contribute optical depth along finite sight lines.
  const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
  const positive = (v, fallback) => Math.max(0, finite(v, fallback));
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const unit = v => clamp(v, 0, 1);
  const seconds = clamp(finite(dt), 0, 5);
  const player = state.player;
  const input = state.input ?? {};
  const valves = state.valves ?? [];
  const smoke = state.smokeVeils ??= [];
  const curtains = state.steamCurtains ??= [];
  const wind = state.wind ?? {};
  const events = [];
  const media = [];
  const valid = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
  const canAct = valid(player) && !player.captured && !player.stunned;
  const controls = state.opticsControls ??= {};
  const valveHeld = Boolean(input.valve ?? input.interact);
  const smokeHeld = Boolean(input.smoke);
  const useValve = valveHeld && !controls.valveHeld;
  const useSmoke = smokeHeld && !controls.smokeHeld;
  controls.valveHeld = valveHeld;
  controls.smokeHeld = smokeHeld;

  function chooseValve() {
    if (!canAct) return null;
    let selected = null;
    let distance = Infinity;
    for (const valve of valves) {
      if (!valid(valve) || valve.disabled || valve.locked) continue;
      if (input.valveId != null && input.valveId !== valve.id) continue;
      const d = Math.hypot(player.x - valve.x, player.y - valve.y);
      if (d > positive(valve.radius, 36) || d >= distance) continue;
      selected = valve;
      distance = d;
    }
    return selected;
  }

  function openValve(valve) {
    if (positive(valve.cooldownRemaining, 0) > 0) {
      events.push({ type: 'valve-cooling', id: valve.id, remaining: valve.cooldownRemaining });
      return;
    }
    const duration = Math.max(0.05, positive(valve.duration, 4.5));
    const fade = positive(valve.fade, 1.4);
    const angle = finite(valve.angle);
    const length = positive(valve.length, 155);
    const pressure = clamp(finite(valve.pressure, 1), 0, 3);
    if (!pressure || !length) return;
    const curtain = {
      valveId: valve.id,
      x: finite(valve.nozzleX, valve.x),
      y: finite(valve.nozzleY, valve.y),
      angle, length, duration, fade,
      age: 0,
      thickness: positive(valve.thickness, 42),
      expansion: Math.max(0.01, positive(valve.expansion, 0.65)),
      extinction: positive(valve.extinction, 0.14) * pressure
    };
    curtains.push(curtain);
    valve.activeRemaining = duration;
    valve.cooldownRemaining = duration + positive(valve.cooldown, 6);
    events.push({
      type: 'steam-release', id: valve.id, x: curtain.x, y: curtain.y,
      noiseRadius: positive(valve.noiseRadius, 105) * Math.sqrt(pressure)
    });
  }

  function releaseSmoke() {
    const charges = Math.floor(positive(player.smokeCharges, 0));
    if (!charges || positive(player.smokeCooldown, 0)) return;
    const settings = state.smokeSettings ?? {};
    const aimX = finite(input.aimX, player.x) - player.x;
    const aimY = finite(input.aimY, player.y) - player.y;
    const distance = Math.hypot(aimX, aimY);
    const range = positive(settings.range, 0);
    const scale = distance ? Math.min(1, range / distance) : 0;
    const x = player.x + aimX * scale;
    const y = player.y + aimY * scale;
    if (scale && typeof state.canThrow === 'function' &&
        !state.canThrow(player, { x, y })) return;
    smoke.push({
      x, y, age: 0,
      vx: finite(player.vx) * 0.12,
      vy: finite(player.vy) * 0.12,
      radius: positive(settings.radius, 78),
      startRadius: positive(settings.startRadius, 12),
      duration: Math.max(0.05, positive(settings.duration, 6)),
      expansion: Math.max(0.01, positive(settings.expansion, 0.9)),
      extinction: positive(settings.extinction, 0.075),
      dispersion: positive(settings.dispersion, 0.12)
    });
    player.smokeCharges = charges - 1;
    player.smokeCooldown = positive(settings.cooldown, 2.5);
    events.push({ type: 'smoke-release', x, y, charges: player.smokeCharges });
  }

  const selected = chooseValve();
  if (selected && useValve) openValve(selected);
  if (canAct && useSmoke) releaseSmoke();
  if (player) player.smokeCooldown = Math.max(0, finite(player.smokeCooldown) - seconds);
  for (const valve of valves) {
    valve.activeRemaining = Math.max(0, finite(valve.activeRemaining) - seconds);
    valve.cooldownRemaining = Math.max(0, finite(valve.cooldownRemaining) - seconds);
    valve.ready = !valve.locked && !valve.disabled && !valve.cooldownRemaining;
  }

  function addMedium(kind, source, x, y, rx, ry, angle, density) {
    if (!(rx > 0 && ry > 0 && density > 0)) return;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const halfX = Math.hypot(rx * cos, ry * sin);
    const halfY = Math.hypot(rx * sin, ry * cos);
    media.push({
      kind, source, x, y, rx, ry, cos, sin, density,
      left: x - halfX, right: x + halfX,
      top: y - halfY, bottom: y + halfY
    });
  }

  function advanceCurtain(c) {
    const duration = positive(c.duration, 4.5);
    const fade = positive(c.fade, 1.4);
    if (c.age >= duration + fade) return false;
    const t = unit(c.age / Math.max(0.01, finite(c.expansion, 0.65)));
    const growth = 1 - (1 - t) ** 3;
    const drift = Math.max(0, c.age - duration);
    const remaining = fade ? unit(1 - drift / fade) : 1;
    const angle = finite(c.angle);
    const half = positive(c.length, 155) * growth / 2;
    const spread = 0.25 + 0.75 * Math.sqrt(growth) + drift * 0.35;
    const width = positive(c.thickness, 42) * spread / 2;
    const x = c.x + Math.cos(angle) * half + finite(wind.x) * drift;
    const y = c.y + Math.sin(angle) * half + finite(wind.y) * drift;
    const density = positive(c.extinction, 0.14) * remaining ** 2;
    c.currentLength = half * 2;
    c.currentThickness = width * 2;
    c.opacity = 1 - Math.exp(-density * width * 2);
    addMedium('steam', c, x, y, half, width, angle, density);
    return true;
  }

  function advanceSmoke(s) {
    const duration = positive(s.duration, 6);
    if (s.age >= duration) return false;
    const fraction = s.age / duration;
    const deceleration = Math.exp(-seconds * 3);
    const travel = (1 - deceleration) / 3;
    s.x += finite(s.vx) * travel + finite(wind.x) * seconds;
    s.y += finite(s.vy) * travel + finite(wind.y) * seconds;
    s.vx = finite(s.vx) * deceleration;
    s.vy = finite(s.vy) * deceleration;
    const t = unit(s.age / Math.max(0.01, finite(s.expansion, 0.9)));
    const start = positive(s.startRadius, 12);
    const growth = t * (2 - t);
    const radius = start + (positive(s.radius, 78) - start) * growth;
    const dilution = 1 + positive(s.dispersion, 0.12) * s.age;
    const fade = 1 - fraction ** 3;
    const density = positive(s.extinction, 0.075) * fade / dilution;
    s.currentRadius = radius * Math.sqrt(dilution);
    s.opacity = 1 - Math.exp(-density * s.currentRadius * 4 / 3);
    addMedium('smoke', s, s.x, s.y, s.currentRadius, s.currentRadius, 0, density);
    return true;
  }

  function advance(list, update) {
    let write = 0;
    for (const item of list) {
      if (!valid(item)) continue;
      item.age = positive(item.age, 0) + seconds;
      if (update(item)) list[write++] = item;
    }
    list.length = write;
  }
  advance(curtains, advanceCurtain);
  advance(smoke, advanceSmoke);

  // Map a segment into unit-circle coordinates, then integrate only the
  // interval inside the medium. Endpoints may both lie inside the ellipse.
  function trace(from, to) {
    let steamDepth = 0;
    let smokeDepth = 0;
    const hits = [];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    const left = Math.min(from.x, to.x);
    const right = Math.max(from.x, to.x);
    const top = Math.min(from.y, to.y);
    const bottom = Math.max(from.y, to.y);
    for (const m of media) {
      if (!length || right < m.left || left > m.right ||
          bottom < m.top || top > m.bottom) continue;
      const ox = from.x - m.x;
      const oy = from.y - m.y;
      const x = (ox * m.cos + oy * m.sin) / m.rx;
      const y = (oy * m.cos - ox * m.sin) / m.ry;
      const u = (dx * m.cos + dy * m.sin) / m.rx;
      const v = (dy * m.cos - dx * m.sin) / m.ry;
      const a = u * u + v * v;
      if (a <= 0) continue;
      const center = -(x * u + y * v) / a;
      const peak = 1 - (x * v - y * u) ** 2 / a;
      if (peak <= 0) continue;
      const half = Math.sqrt(peak / a);
      const enter = Math.max(0, center - half);
      const exit = Math.min(1, center + half);
      if (exit <= enter) continue;
      const span = exit - enter;
      const mid = (enter + exit) / 2 - center;
      const profile = m.kind === 'steam' ? 1 :
        unit(peak - a * (mid * mid + span * span / 12));
      const depth = length * span * profile * m.density;
      if (m.kind === 'steam') steamDepth += depth;
      else smokeDepth += depth;
      hits.push({ kind: m.kind, enter, exit, depth });
    }
    hits.sort((a, b) => a.enter - b.enter);
    const transmission = Math.exp(-steamDepth - smokeDepth);
    const threshold = unit(finite(state.sightThreshold, 0.15));
    return {
      steamDepth, smokeDepth, hits, transmission,
      occlusion: 1 - transmission, blocked: transmission <= threshold
    };
  }

  const rays = [];
  for (const ray of state.sightRays ?? []) {
    const target = ray.to ?? player;
    if (!valid(ray.from) || !valid(target)) continue;
    ray.optics = trace(ray.from, target);
    rays.push(ray.optics);
  }
  for (const guard of state.guards ?? []) {
    if (!valid(guard) || !valid(player)) continue;
    const result = trace(valid(guard.eye) ? guard.eye : guard, player);
    guard.steamSmokeTransmission = result.transmission;
    guard.veilBlocked = result.blocked;
  }
  state.opticalMedia = media;
  return { media, rays, trace, events, valve: selected };
}
