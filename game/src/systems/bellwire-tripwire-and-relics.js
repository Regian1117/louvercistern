export function evaluateTripwireAndRelicHeist(state, dt) {
  // Keep the previous foot position here so movement and collision systems
  // can update the player independently before the heist checks run.
  const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
  const positive = (v, fallback) => Math.max(0, finite(v, fallback));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const valid = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
  const seconds = clamp(finite(dt), 0, 5);
  const player = state.player;
  const input = state.input ?? {};
  const wires = state.tripwires ?? state.bellwires ?? [];
  const relics = state.relics ?? [];
  const heist = state.heist ??= {};
  const events = [];
  const alarm = state.alarm ??= {};
  const epsilon = 1e-8;
  const startTime = positive(heist.elapsed, 0);
  const endTime = startTime + seconds;
  const available = valid(player) && !player.captured && !heist.extracted;
  const canUse = available && !player.stunned;
  const previous = valid(heist.previous) && !player?.teleported
    ? heist.previous
    : valid(player) && !player.teleported
      ? { x: finite(player.prevX, player.x), y: finite(player.prevY, player.y) }
      : player;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const cross = (x, y, u, v) => x * v - y * u;

  function closest(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared
      ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared, 0, 1)
      : 0;
    return { x: a.x + dx * t, y: a.y + dy * t };
  }

  // Return the earliest contact with the capsule around the wire. Round
  // end caps matter when a fast diagonal step just catches a mounting post.
  function sweep(a, b, radius) {
    const dx = player.x - previous.x;
    const dy = player.y - previous.y;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared <= epsilon) return null;
    if (distance(previous, closest(previous, a, b)) <= radius) return 0;
    const ux = b.x - a.x;
    const uy = b.y - a.y;
    const length = Math.hypot(ux, uy);
    let first = Infinity;
    const rate = cross(ux, uy, dx, dy);
    if (length > epsilon && Math.abs(rate) > epsilon) {
      const side = cross(ux, uy, previous.x - a.x, previous.y - a.y);
      for (const edge of [-radius, radius]) {
        const t = (edge * length - side) / rate;
        if (t < 0 || t > 1) continue;
        const x = previous.x + dx * t - a.x;
        const y = previous.y + dy * t - a.y;
        const along = (x * ux + y * uy) / length;
        if (along >= 0 && along <= length) first = Math.min(first, t);
      }
    }
    for (const post of [a, b]) {
      const ox = previous.x - post.x;
      const oy = previous.y - post.y;
      const dot = ox * dx + oy * dy;
      const c = ox * ox + oy * oy - radius * radius;
      const discriminant = dot * dot - lengthSquared * c;
      if (discriminant < 0) continue;
      const t = (-dot - Math.sqrt(discriminant)) / lengthSquared;
      if (t >= 0 && t <= 1) first = Math.min(first, t);
    }
    return Number.isFinite(first) ? first : null;
  }

  function windowAt(wire, time) {
    const cycle = positive(wire.period, 0);
    if (!cycle) return { open: true, remaining: Infinity, wait: 0 };
    const span = clamp(finite(wire.window, cycle * 0.45), 0, cycle);
    const phase = ((time - finite(wire.offset)) % cycle + cycle) % cycle;
    if (span === cycle) return { open: true, remaining: Infinity, wait: 0 };
    return {
      open: phase < span,
      remaining: Math.max(0, span - phase),
      wait: phase < span ? 0 : cycle - phase
    };
  }

  const crossings = [];
  let target = null;
  let nearest = Infinity;
  for (const wire of wires) {
    const a = wire.a ?? { x: wire.x1, y: wire.y1 };
    const b = wire.b ?? { x: wire.x2, y: wire.y2 };
    const cooldown = positive(wire.cooldownRemaining, 0);
    wire.cooldownRemaining = Math.max(0, cooldown - seconds);
    wire.disarmWindow = windowAt(wire, endTime);
    if (!available || wire.disabled || wire.disarmed || !valid(a) || !valid(b)) {
      wire.touching = false;
      wire.disarmProgress = 0;
      continue;
    }
    const foot = closest(player, a, b);
    const radius = positive(player.radius, 5) + positive(wire.thickness, 1) / 2;
    const touching = distance(player, foot) <= radius;
    const hit = wire.touching ? null : sweep(a, b, radius);
    wire.touching = touching;
    const ducked = wire.canCrouchUnder &&
      (player.stance === 'crouch' || player.stance === 'sneak');
    if (hit != null && hit * seconds >= cooldown && !ducked) {
      const x = previous.x + (player.x - previous.x) * hit;
      const y = previous.y + (player.y - previous.y) * hit;
      crossings.push({ wire, x, y, at: hit * seconds });
    }
    const latch = valid(wire.latch) ? wire.latch : distance(player, a) < distance(player, b) ? a : b;
    const reach = distance(player, latch);
    if (canUse && !wire.sealed && reach <= positive(wire.disarmRadius, 30) &&
        reach < nearest && (input.wireId == null || input.wireId === wire.id)) {
      target = wire;
      nearest = reach;
    }
  }

  const holding = canUse && Boolean(input.disarm ?? input.interact);
  for (const wire of wires) {
    if (wire !== target || !holding) {
      wire.disarmProgress = 0;
      continue;
    }
    const duration = positive(wire.disarmDuration, 0.8);
    const opening = windowAt(wire, startTime);
    const prior = opening.open ? positive(wire.disarmProgress, 0) : 0;
    const finish = opening.wait + Math.max(0, duration - prior);
    const span = opening.open ? opening.remaining : positive(wire.window, wire.period * 0.45);
    const crossing = crossings.find(item => item.wire === wire);
    if (finish <= seconds && finish - opening.wait <= span &&
        finish < (crossing?.at ?? Infinity) && (opening.open || span > 0)) {
      wire.disarmed = true;
      wire.disarmProgress = duration;
      events.push({ type: 'wire-disarmed', id: wire.id, at: startTime + finish });
    } else if (wire.disarmWindow.open && !crossing) {
      const uninterrupted = opening.open && opening.remaining >= seconds;
      const elapsed = uninterrupted ? prior + seconds :
        positive(wire.window, wire.period * 0.45) - wire.disarmWindow.remaining;
      wire.disarmProgress = clamp(elapsed, 0, duration);
    } else {
      wire.disarmProgress = 0;
    }
  }

  function coolAlarm(elapsed) {
    const hold = positive(alarm.remaining, 0);
    alarm.remaining = Math.max(0, hold - elapsed);
    const decay = positive(alarm.decay, 0.12) * Math.max(0, elapsed - hold);
    alarm.level = clamp(finite(alarm.level) - decay, 0, 1);
  }

  let cursor = 0;
  crossings.sort((a, b) => a.at - b.at);
  for (const { wire, x, y, at } of crossings) {
    if (wire.disarmed) continue;
    coolAlarm(at - cursor);
    cursor = at;
    wire.cooldownRemaining = Math.max(0, positive(wire.cooldown, 3) - (seconds - at));
    wire.trips = positive(wire.trips, 0) + 1;
    if (wire.singleUse) wire.disabled = true;
    alarm.level = Math.min(1, alarm.level + positive(wire.surge, 0.75));
    alarm.remaining = Math.max(alarm.remaining, positive(wire.alarmDuration, 6));
    alarm.origin = { x, y };
    heist.trips = positive(heist.trips, 0) + 1;
    const radius = positive(wire.bellRadius, 460);
    const listeners = new Set(state.guards ?? []);
    if (state.keeper) listeners.add(state.keeper);
    for (const guard of listeners) {
      if (!valid(guard) || guard.disabled || guard.deaf) continue;
      if (distance(guard, alarm.origin) > radius * positive(guard.hearingGain, 1)) continue;
      guard.investigate = { x, y, reason: 'bellwire' };
      guard.alert = Math.max(finite(guard.alert), alarm.level);
    }
    events.push({ type: 'bellwire', id: wire.id, x, y, at: startTime + at, level: alarm.level });
  }
  coolAlarm(seconds - cursor);
  alarm.active = alarm.remaining > 0 || alarm.level >= finite(alarm.threshold, 0.5);

  function isSeal(relic) {
    return relic.orchidSeal === true || [relic.id, relic.name, relic.type].some(value =>
      String(value).toLowerCase().replace(/[ _-]/g, '') === 'orchidseal');
  }

  let pickup = null;
  let reach = Infinity;
  for (const relic of relics) {
    if (!canUse || relic.collected || relic.locked || relic.disabled || !valid(relic)) continue;
    const d = distance(player, relic);
    if (d > positive(relic.pickupRadius, 24) || d >= reach) continue;
    if (input.relicId != null && input.relicId !== relic.id) continue;
    if (typeof state.canReach === 'function' && !state.canReach(player, relic)) continue;
    pickup = relic;
    reach = d;
  }
  const take = input.collect ?? (input.interact && !target);
  if (pickup && (take || pickup.autoCollect)) {
    pickup.collected = true;
    pickup.collectedAt = endTime;
    events.push({ type: isSeal(pickup) ? 'orchid-seal' : 'relic', id: pickup.id });
  }
  const collected = relics.filter(r => r.collected);
  heist.relicCount = collected.length;
  heist.value = collected.reduce((sum, r) => sum + positive(r.value, 1), 0);
  heist.hasSeal = Boolean(heist.hasSeal || collected.some(isSeal));
  heist.remaining = relics.filter(r => r.required && !r.collected).map(r => r.id);
  const exit = state.extraction ?? state.exit;
  const minimum = positive(exit?.requiredCount, 0);
  const ready = heist.hasSeal && !heist.remaining.length && collected.length >= minimum;
  const inside = canUse && valid(exit) && (Number.isFinite(exit.width) && Number.isFinite(exit.height)
    ? player.x >= exit.x && player.x <= exit.x + exit.width &&
      player.y >= exit.y && player.y <= exit.y + exit.height
    : distance(player, exit) <= positive(exit.radius, 32));
  heist.exitReady = ready && Boolean(exit) && !exit?.locked && !(exit?.requireQuiet && alarm.active);
  const extracting = inside && heist.exitReady && (input.extract ?? input.interact ?? exit.autoExtract);
  if (!heist.extracted) {
    heist.extractProgress = extracting ? positive(heist.extractProgress, 0) + seconds : 0;
    if (extracting && heist.extractProgress >= positive(exit.duration, 0.75)) {
      heist.extracted = true;
      heist.completedAt = endTime;
      events.push({ type: 'extracted', value: heist.value, relics: heist.relicCount, at: endTime });
    }
    heist.elapsed = endTime;
  }
  heist.previous = valid(player) ? { x: player.x, y: player.y } : null;
  return { heist, alarm, events, target, pickup, inside: Boolean(inside) };
}
