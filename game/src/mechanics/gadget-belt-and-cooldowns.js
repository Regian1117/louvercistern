export function triggerConservatoryGadget(state, slotIndex, targetPoint) {
  // Use slot -1 for a passive refresh. All clocks use simulation seconds.
  const player = state.player ?? {};
  const now = Math.max(0, state.time ?? state.elapsed ?? 0);
  const catalog = [
    {
      id: "steam", name: "Steam valve", capacity: 2, recharge: 16,
      cooldown: 2, range: 145, radius: 56, duration: 4,
      hint: "Screen a crossing. Stay inside the drifting cloud.",
      color: "#b7eee8",
    },
    {
      id: "chime", name: "Glass chime", capacity: 3, recharge: 10,
      cooldown: 1.2, range: 240, radius: 170, duration: 3,
      hint: "Draw nearby patrols toward the impact.",
      color: "#ffce85",
    },
    {
      id: "moss", name: "Moss soles", capacity: 2, recharge: 19,
      cooldown: 5, range: 0, radius: 0, duration: 5,
      hint: "Silence your steps, including a dash.",
      color: "#9dda80",
    },
    {
      id: "prism", name: "Sun prism", capacity: 1, recharge: 22,
      cooldown: 4, range: 175, radius: 75, duration: 2.5,
      hint: "Dazzle guards around the reflected beam.",
      color: "#fff1ae",
    },
    {
      id: "vine", name: "Coiled vine", capacity: 2, recharge: 14,
      cooldown: 2, range: 155, radius: 46, duration: 3.5,
      hint: "Slow patrols crossing the planted patch.",
      color: "#67c594",
    },
    {
      id: "echo", name: "Echo lens", capacity: 2, recharge: 12,
      cooldown: 3, range: 0, radius: 300, duration: 7,
      hint: "Reveal nearby patrol routes through the foliage.",
      color: "#c9bbff",
    },
  ];
  const combinations = [
    ["steam", "prism", "Whiteout", "Double the dazzle time"],
    ["chime", "vine", "Snare", "Widen the vine patch"],
    ["moss", "steam", "Soft veil", "Carry the cloud with you"],
    ["echo", "chime", "Resonance", "Reach distant patrols"],
    ["vine", "moss", "Green path", "Extend silent movement"],
    ["prism", "echo", "Afterimage", "Reveal every route"],
  ];
  const belt = state.gadgetBelt ??= {
    slots: [], effects: [], lockUntil: 0, last: null, sequence: 0,
  };
  const stats = state.stats ??= {};
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const slots = catalog.map((spec, i) => {
    const entry = belt.slots[i] ??= {
      charges: spec.capacity, readyAt: 0, refillAt: null, uses: 0,
    };
    // A spent stack restores one cell at a time, even after a long pause.
    while (entry.refillAt != null && entry.refillAt <= now) {
      entry.charges = Math.min(spec.capacity, entry.charges + 1);
      entry.refillAt = entry.charges === spec.capacity
        ? null : entry.refillAt + spec.recharge;
    }
    return entry;
  });
  belt.effects = belt.effects.filter(effect => effect.until > now);
  for (const effect of belt.effects) {
    if (effect.follows) {
      effect.x = player.x;
      effect.y = player.y;
    }
  }
  function comboFor(id) {
    const last = belt.last;
    if (!last || now < last.at || now - last.at > 3) return null;
    return combinations.find(pair => pair[0] === last.id && pair[1] === id);
  }
  function remaining(entry) {
    const refill = entry.charges ? 0 : entry.refillAt;
    return Math.max(0, entry.readyAt - now, belt.lockUntil - now, refill - now);
  }
  function describe(spec, i) {
    const entry = slots[i];
    const delay = remaining(entry);
    const refill = Math.max(0, (entry.refillAt ?? now) - now);
    const combo = comboFor(spec.id);
    const aim = spec.range ? "Aim within " + spec.range + " units" : "Self cast";
    const status = delay ? "Ready in " + delay.toFixed(1) + "s" : "Ready";
    const tooltip = [
      spec.name + "  " + entry.charges + "/" + spec.capacity,
      spec.hint,
      aim + " · " + spec.duration + "s",
      status,
    ];
    if (refill) tooltip.push("Next charge in " + refill.toFixed(1) + "s");
    if (combo) tooltip.push(combo[2] + " · " + combo[3]);
    return {
      ...spec, slot: i, charges: entry.charges, delay, refill,
      progress: 1 - refill / spec.recharge,
      ready: delay === 0 && entry.charges > 0,
      combo: combo?.[2] ?? null, tooltip: tooltip.join("\n"),
    };
  }
  function synchronize() {
    belt.hud = catalog.map(describe);
    const active = belt.effects;
    function covers(effect, actor) {
      return distance(effect, actor) <= effect.radius;
    }
    player.inSteam = active.some(e => e.id === "steam" && covers(e, player));
    player.silent = active.some(e => e.id === "moss");
    for (const guard of state.guards ?? []) {
      let slow = 1;
      let vision = 1;
      let revealed = false;
      let lure = null;
      for (const effect of active) {
        if (!covers(effect, guard)) continue;
        switch (effect.id) {
          case "vine":
            slow = Math.min(slow, 0.3);
            break;
          case "prism":
            vision = 0;
            break;
          case "steam":
            vision = Math.min(vision, 0.35);
            break;
          case "echo":
            revealed = true;
            break;
          case "chime":
            lure = { x: effect.x, y: effect.y, until: effect.until };
            break;
        }
      }
      guard.gadgetSpeed = slow;
      guard.gadgetVision = vision;
      guard.routeRevealed = revealed;
      guard.gadgetLure = lure;
    }
  }
  function finish(ok, reason, effect = null) {
    synchronize();
    return { ok, reason, effect, hud: belt.hud, effects: belt.effects };
  }
  if (slotIndex === -1) return finish(true, "refresh");
  if (!Number.isInteger(slotIndex) || !catalog[slotIndex]) {
    return finish(false, "unknown-slot");
  }
  const spec = catalog[slotIndex];
  const entry = slots[slotIndex];
  if (state.paused || state.completed || player.captured) {
    return finish(false, "inactive");
  }
  if (!entry.charges) return finish(false, "empty");
  if (remaining(entry) > 0) return finish(false, "cooldown");
  const point = spec.range ? targetPoint ?? player : player;
  if (![point.x, point.y, player.x, player.y].every(Number.isFinite)) {
    return finish(false, "invalid-position");
  }
  if (distance(point, player) > spec.range) return finish(false, "range");
  const bounds = state.bounds;
  if (bounds && (point.x < (bounds.x ?? 0) || point.y < (bounds.y ?? 0)
      || point.x > (bounds.x ?? 0) + bounds.width
      || point.y > (bounds.y ?? 0) + bounds.height)) {
    return finish(false, "outside");
  }
  if (spec.range && state.canTarget?.(player, point, spec.id) === false) {
    return finish(false, "blocked");
  }
  const combo = comboFor(spec.id);
  const effect = {
    id: spec.id, serial: ++belt.sequence, x: point.x, y: point.y,
    radius: spec.radius, follows: !spec.range, started: now,
    until: now + spec.duration, combo: combo?.[2] ?? null,
  };
  switch (effect.combo) {
    case "Whiteout":
      effect.until += spec.duration;
      break;
    case "Snare":
      effect.radius *= 1.8;
      break;
    case "Soft veil":
      effect.follows = true;
      effect.x = player.x;
      effect.y = player.y;
      break;
    case "Resonance":
      effect.radius *= 2;
      break;
    case "Green path":
      effect.until += 4;
      break;
    case "Afterimage":
      effect.radius = Number.MAX_SAFE_INTEGER;
      break;
  }
  entry.charges--;
  entry.uses++;
  entry.readyAt = now + spec.cooldown;
  entry.refillAt ??= now + spec.recharge;
  belt.lockUntil = now + 0.25;
  belt.last = { id: spec.id, at: now };
  belt.effects.push(effect);
  stats.gadgetsUsed = (stats.gadgetsUsed ?? 0) + 1;
  if (combo) stats.combos = (stats.combos ?? 0) + 1;
  return finish(true, "deployed", effect);
}
