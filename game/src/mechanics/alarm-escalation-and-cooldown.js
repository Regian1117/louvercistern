export function stepAlarmEscalationLadder(state, dt, spotted) {
  // Detection accepts a boolean, a normalized strength, or a sensor report.
  // The caller advances this clock during grace while actors hold position.
  const player = state.player ?? {};
  const stats = state.stats ??= {};
  const tiers = [
    {
      name: "QUIET", enter: 0, release: 0, hold: 0,
      speed: 1, sight: 1, hearing: 1, pursuit: 0,
      color: "#8bdfbf", message: "Patrols following their routes",
    },
    {
      name: "WARY", enter: 22, release: 12, hold: 0.45,
      speed: 1.06, sight: 1.08, hearing: 1.15, pursuit: 1.5,
      color: "#efd886", message: "Break sight before they investigate",
    },
    {
      name: "SEARCH", enter: 55, release: 37, hold: 1.4,
      speed: 1.18, sight: 1.18, hearing: 1.35, pursuit: 4,
      color: "#ffa464", message: "Leave the last sighting and find shade",
    },
    {
      name: "ALARM", enter: 100, release: 70, hold: 3,
      speed: 1.36, sight: 1.32, hearing: 1.55, pursuit: 8,
      color: "#ff616d", message: "Hide until the pursuit ends",
    },
  ];
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const initial = Number.isFinite(state.suspicion)
    ? clamp(state.suspicion, 0, 100) : 0;
  const alarm = state.alarmLadder ??= {
    meter: initial,
    index: tiers.filter(tier => initial >= tier.enter).length - 1,
    clock: 0,
    hold: 0,
    grace: 0,
    graceCooldown: 0,
    lostFor: 0,
    visibleFor: 0,
    lastSeen: null,
    memory: 0,
    contact: false,
    episode: null,
    bonusCooldown: 0,
    events: [],
    history: [],
  };
  const report = spotted && typeof spotted === "object" ? spotted : {};
  const raw = typeof spotted === "number" ? spotted
    : report.strength ?? (report.visible ?? Boolean(spotted) ? 1 : 0);
  const strength = Number.isFinite(raw) ? clamp(raw, 0, 1) : 0;
  const shade = Boolean(player.inShade ?? state.inShade);
  const steam = Boolean(player.inSteam);
  const contact = strength > 0 && !player.hidden && !report.occluded;
  const duration = !state.paused && !state.completed && Number.isFinite(dt)
    ? Math.max(0, dt) : 0;
  alarm.events = [];
  let frozen = 0;
  let bonus = 0;
  function record(type, fields = {}) {
    const event = {
      type, time: alarm.clock, meter: alarm.meter,
      level: tiers[alarm.index].name, ...fields,
    };
    alarm.events.push(event);
    alarm.history.push(event);
    if (alarm.history.length > 32) alarm.history.shift();
  }
  function increment(key, amount = 1) {
    stats[key] = (stats[key] ?? 0) + amount;
  }
  function changeLevel(next) {
    const previous = alarm.index;
    const rising = next > previous;
    alarm.index = next;
    alarm.hold = rising ? tiers[next].hold : 0;
    record(rising ? "escalate" : "recover", { from: tiers[previous].name });
    if (rising) {
      alarm.memory = Math.max(alarm.memory, tiers[next].pursuit);
      if (next === 1) increment("warnings");
      if (next === 2) increment("searches");
      if (next === 3) {
        increment("alarms");
        if (alarm.episode) alarm.episode.failed = true;
        alarm.bonusCooldown = Math.max(alarm.bonusCooldown, 6);
      }
    } else if (previous === 3) {
      increment("escapes");
    }
  }
  function beginContact() {
    alarm.contact = true;
    alarm.visibleFor = 0;
    if (!alarm.episode) {
      alarm.episode = {
        peak: alarm.meter, exposure: 0, failed: alarm.index === 3,
        started: alarm.clock, eligible: alarm.bonusCooldown <= 0,
      };
      increment("sightings");
      record("sighted", { guardId: report.guardId ?? null });
      if (alarm.index < 2 && alarm.graceCooldown <= 0) {
        alarm.grace = 0.14;
        alarm.graceCooldown = 4;
        record("grace", { duration: alarm.grace });
      }
    }
    alarm.lostFor = 0;
  }
  function endContact() {
    alarm.contact = false;
    alarm.grace = 0;
    alarm.visibleFor = 0;
    alarm.lostFor = 0;
    record("lost");
  }
  function settleEpisode() {
    const episode = alarm.episode;
    if (!episode || alarm.lostFor < 1.25) return;
    alarm.episode = null;
    if (episode.failed || !episode.eligible || episode.exposure < 0.18) return;
    if (episode.peak < 72 || episode.peak >= 100) return;
    const points = 50 + Math.floor((episode.peak - 72) * 2) + (shade ? 15 : 0);
    increment("nearMisses");
    increment("nearMissPoints", points);
    bonus += points;
    alarm.bonusCooldown = 9;
    record("near-miss", { points, peak: episode.peak });
  }
  function gainRate() {
    const posture = player.crouching ? 0.72 : 1;
    const motion = player.dashing ? 1.6 : player.moving ? 1.12 : 1;
    const cover = (shade ? 0.58 : 1) * (steam ? 0.18 : 1);
    const focus = 1 + Math.min(0.45, alarm.visibleFor * 0.15);
    return 38 * strength * posture * motion * cover * focus;
  }
  function drainRate() {
    if (alarm.hold > 0) return 0;
    const delay = steam ? 0.1 : shade ? 0.25 : 0.8;
    if (alarm.lostFor < delay) return 0;
    const cover = (shade ? 13 : 0) + (steam ? 8 : 0);
    const still = player.crouching && !player.moving ? 5 : 0;
    return (10 + cover + still) * (alarm.index === 3 ? 0.75 : 1);
  }
  if (duration > 0 && contact !== alarm.contact) {
    if (contact) beginContact();
    else endContact();
  }
  // Bound integration error around threshold changes and cooldown expiry.
  let left = duration;
  while (left > 1e-9) {
    const step = Math.min(left, 1 / 60, alarm.grace || Infinity);
    left -= step;
    alarm.clock += step;
    for (const key of ["hold", "graceCooldown", "bonusCooldown", "memory"]) {
      alarm[key] = Math.max(0, alarm[key] - step);
    }
    if (contact) {
      alarm.lastSeen = { x: player.x, y: player.y, time: alarm.clock };
      alarm.memory = Math.max(1, tiers[alarm.index].pursuit);
      if (alarm.grace > 0) {
        frozen += step;
        alarm.grace = Math.max(0, alarm.grace - step);
        continue;
      }
      alarm.visibleFor += step;
      alarm.episode.exposure += step;
      increment("exposedSeconds", step);
      alarm.meter = Math.min(100, alarm.meter + gainRate() * step);
      alarm.episode.peak = Math.max(alarm.episode.peak, alarm.meter);
      stats.peakSuspicion = Math.max(stats.peakSuspicion ?? 0, alarm.meter);
      while (alarm.index < 3 && alarm.meter >= tiers[alarm.index + 1].enter) {
        changeLevel(alarm.index + 1);
      }
    } else {
      alarm.lostFor += step;
      const drained = Math.min(alarm.meter, drainRate() * step);
      alarm.meter -= drained;
      if (shade && drained) increment("shadeRecovery", drained);
      while (alarm.index && !alarm.hold && alarm.meter <= tiers[alarm.index].release) {
        changeLevel(alarm.index - 1);
      }
      settleEpisode();
      if (!alarm.memory) alarm.lastSeen = null;
    }
    if (alarm.index === 3) increment("alarmSeconds", step);
    if (!alarm.index) increment("quietSeconds", step);
    if (shade) increment("shadeSeconds", step);
  }
  const tier = tiers[alarm.index];
  state.suspicion = alarm.meter;
  state.alarmLevel = tier.name;
  state.hitstopRemaining = alarm.grace;
  state.patrolModifiers = {
    speed: tier.speed, sight: tier.sight, hearing: tier.hearing,
    investigate: alarm.memory > 0 ? alarm.lastSeen : null,
  };
  return {
    level: tier.name, index: alarm.index, meter: alarm.meter,
    color: tier.color, message: tier.message, bonus,
    nextThreshold: tiers[alarm.index + 1]?.enter ?? null,
    recoverBelow: tier.release, holdRemaining: alarm.hold,
    hitstop: frozen, actorDt: Math.max(0, duration - frozen),
    graceRemaining: alarm.grace, events: alarm.events,
    rate: contact ? (alarm.grace ? 0 : gainRate()) : -drainRate(),
    modifiers: state.patrolModifiers,
  };
}
