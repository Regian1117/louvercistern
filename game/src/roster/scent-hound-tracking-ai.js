export function stepScentHoundTracking(state, hound, dt) {
  // World coordinates, seconds, radians. state.time denotes the end of
  // the supplied interval. Nodes carry {x,y,time,strength,trailId,id}.
  // An explicit water node also works on maps without a terrain sampler.
  const spec = hound.spec ?? getWardenArchetypeSpec('scent-hound');
  const finite = Number.isFinite;
  const number = (v, fallback = 0) => finite(v) ? v : fallback;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const point = p => ({ x: p.x, y: p.y });
  const valid = p => finite(p?.x) && finite(p?.y);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const water = p => Boolean(state.isWater?.(p.x, p.y));
  const walkable = p => state.canWalk?.(p.x, p.y, hound) !== false;
  const elapsed = Math.max(0, number(dt));
  const end = number(state.time, number(hound.tracking?.time) + elapsed);
  const start = end - elapsed;
  const nose = Math.max(1, number(hound.noseRadius, 144));
  const lifetime = Math.max(0.1, number(hound.scentLifetime, 18));
  const arrival = Math.max(1, number(hound.arrivalRadius, 5));
  const wind = { x: number(state.wind?.x), y: number(state.wind?.y) };
  const windSpeed = Math.hypot(wind.x, wind.y);
  const windAngle = windSpeed > 0 ? Math.atan2(wind.y, wind.x) : 0;
  const track = hound.tracking ??= {
    time: start,
    mode: 'patrol',
    home: point(hound),
    heading: number(hound.angle),
    speed: 0,
    confidence: 0,
    lastDry: null,
    lastSeen: null,
    lastContact: start,
    trail: null,
    frontier: null,
    consumed: [],
    history: [],
    target: null,
    castOrigin: null,
    castTime: 0,
    blocked: 0,
    breakAt: null,
    rejected: null,
    rejectUntil: start,
  };
  const samples = [];
  for (const raw of state.scentNodes ?? []) {
    if (!valid(raw)) continue;
    const time = number(raw.time, end - Math.max(0, number(raw.age)));
    if (time < start - lifetime || time > end) continue;
    const trail = raw.trailId ?? 'player';
    const key = JSON.stringify([trail, raw.id ?? [time, raw.x, raw.y]]);
    samples.push({
      ...point(raw), time, trail, key,
      wet: Boolean(raw.water || raw.break || water(raw)),
      strength: clamp(number(raw.strength, 1), 0, 2),
    });
  }
  samples.sort((a, b) => a.time - b.time);

  // Sample the segment, including its destination. The caller can provide
  // exact geometry for narrow channels and walls between grid cells.
  function crossesWater(a, b) {
    if (state.crossesWater?.(a, b)) return true;
    if (!state.isWater) return false;
    const count = Math.max(1, Math.ceil(distance(a, b) / 3));
    for (let i = 1; i <= count; i++) {
      const t = i / count;
      if (state.isWater(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return true;
    }
    return false;
  }

  function bestTrace(now) {
    let best = null;
    let bestScore = 0.035;
    const breaks = new Map();
    for (const node of samples) {
      if (node.time > now) break;
      if (node.wet) {
        breaks.set(node.trail, node.time);
        continue;
      }
      const age = now - node.time;
      if (age >= lifetime || track.consumed.includes(node.key)) continue;
      if (node.key === track.rejected && now < track.rejectUntil) continue;
      const same = track.trail === node.trail;
      if (same && track.frontier != null && node.time < track.frontier) continue;
      const washed = same && track.frontier != null && breaks.get(node.trail) >= track.frontier;
      const direct = distance(hound, node);
      if (washed && direct > arrival * 2) continue;
      if (direct > nose * 1.5) continue;

      // Wind moves the airborne plume, never the footprint itself.
      const drift = Math.min(age * 0.65, nose * 0.45 / Math.max(1, windSpeed));
      const plume = { x: node.x + wind.x * drift, y: node.y + wind.y * drift };
      const airDistance = distance(hound, plume);
      const effective = Math.min(direct * 1.14, airDistance);
      if (effective >= nose || crossesWater(hound, node)) continue;
      if (state.hasLineOfSight?.(hound, node) === false) continue;
      const freshness = (1 - age / lifetime) ** 1.6;
      const proximity = (1 - effective / nose) ** 1.35;
      const facing = Math.atan2(node.y - hound.y, node.x - hound.x);
      const alignment = 0.86 + 0.14 * Math.cos(facing - track.heading);
      const continuity = same && !washed ? 1.35 : 1;
      const score = node.strength * freshness * proximity * alignment * continuity;
      if (score <= bestScore) continue;
      bestScore = score;
      best = { node, score, plume };
    }
    return best;
  }

  function remember(node, now) {
    if (node.trail !== track.trail) {
      track.history.length = 0;
      track.breakAt = null;
    }
    track.trail = node.trail;
    track.frontier = node.time;
    track.lastDry = point(node);
    track.lastContact = now;
    track.consumed.push(node.key);
    if (track.consumed.length > 128) track.consumed.shift();
    const tail = track.history.at(-1);
    if (!tail || distance(tail, node) > arrival * 2) {
      track.history.push(point(node));
      if (track.history.length > 8) track.history.shift();
    }
    track.castTime = 0;
    track.castOrigin = null;
  }

  function recover(now, seconds) {
    const lostFor = now - track.lastContact;
    if (!track.lastDry && !track.lastSeen || lostFor > spec.alert.memory) {
      track.mode = 'patrol';
      track.trail = null;
      track.frontier = null;
      track.lastDry = null;
      track.lastSeen = null;
      track.breakAt = null;
      track.history.length = 0;
      track.castOrigin = null;
      track.castTime = 0;
      return valid(hound.patrolTarget) ? point(hound.patrolTarget) : point(track.home);
    }
    if (track.lastSeen && lostFor < 1.4 && distance(hound, track.lastSeen) > arrival) {
      track.mode = 'investigate';
      return point(track.lastSeen);
    }
    if (!track.castOrigin) {
      track.castOrigin = point(track.lastDry ?? track.lastSeen);
      track.castTime = 0;
    }
    track.castTime += seconds;
    if (track.castTime > 2.8 && track.history.length) {
      track.mode = 'backtrack';
      const prior = track.history.at(-1);
      if (distance(hound, prior) > arrival && track.blocked < 0.6) return point(prior);
      track.castOrigin = track.history.pop();
      track.castTime = 0;
      track.blocked = 0;
    }
    track.mode = track.breakAt != null ? 'bank-search' : 'cast';
    const phase = track.castTime * 2.7;
    const radius = Math.min(nose * 0.46, 12 + track.castTime * 9);
    const cross = Math.sin(phase) * radius;
    const up = (1 - Math.cos(phase)) * radius * 0.45;
    return {
      x: track.castOrigin.x - Math.sin(windAngle) * cross - Math.cos(windAngle) * up,
      y: track.castOrigin.y + Math.cos(windAngle) * cross - Math.sin(windAngle) * up,
    };
  }

  function move(target, speed, seconds) {
    const gap = distance(hound, target);
    const desired = Math.atan2(target.y - hound.y, target.x - hound.x);
    const turn = spec.turnRate * seconds;
    if (gap > 0.01) {
      track.heading = wrap(track.heading + clamp(wrap(desired - track.heading), -turn, turn));
    }
    const alignment = Math.max(0, Math.cos(desired - track.heading));
    const requested = gap <= arrival ? 0 : speed * alignment;
    track.speed += clamp(requested - track.speed, -420 * seconds, 240 * seconds);
    const stride = Math.min(Math.max(0, gap - arrival * 0.5), track.speed * seconds);
    if (stride < 0.001) {
      if (gap <= arrival) track.blocked = 0;
      return;
    }
    for (const offset of [0, 0.58, -0.58, 1.12, -1.12]) {
      const direction = track.heading + offset;
      const next = {
        x: hound.x + Math.cos(direction) * stride,
        y: hound.y + Math.sin(direction) * stride,
      };
      if (!walkable(next) || crossesWater(hound, next)) continue;
      hound.x = next.x;
      hound.y = next.y;
      track.blocked = 0;
      return;
    }
    track.speed = 0;
    track.blocked += seconds;
  }

  const steps = Math.ceil(elapsed * 60);
  for (let i = 1; i <= steps; i++) {
    const seconds = elapsed / steps;
    const now = start + i * seconds;
    const player = state.player;
    const visible = valid(player) && !player.hidden && !player.inWater
      && !water(player) && distance(hound, player) < spec.vision.range
      && spec.vision.gain(distance(hound, player),
        Math.atan2(player.y - hound.y, player.x - hound.x) - track.heading) > 0
      && state.hasLineOfSight?.(hound, player) !== false
      && !crossesWater(hound, player);
    let speed = spec.speed.investigate;
    if (visible) {
      track.mode = 'pursuit';
      track.target = track.lastSeen = point(player);
      track.lastContact = now;
      track.confidence = 1;
      track.castOrigin = null;
      speed = spec.speed.chase;
    } else {
      const trace = water(hound) ? null : bestTrace(now);
      if (trace) {
        track.mode = 'tracking';
        track.target = point(trace.node);
        track.confidence = clamp(trace.score, 0, 1);
        speed += (spec.speed.chase - speed) * track.confidence;
        if (distance(hound, trace.node) <= arrival) remember(trace.node, now);
        if (track.blocked > 0.55) {
          track.rejected = trace.node.key;
          track.rejectUntil = now + 2;
          track.blocked = 0;
        }
      } else {
        const wet = samples.find(n => n.wet && n.trail === track.trail
          && n.time >= track.frontier && n.time <= now && distance(hound, n) < nose);
        if (wet || water(hound)) track.breakAt ??= now;
        track.confidence *= Math.exp(-seconds * (track.breakAt == null ? 0.65 : 2.4));
        track.target = recover(now, seconds);
        if (track.mode === 'patrol') speed = spec.speed.walk;
      }
    }
    move(track.target, speed, seconds);
    hound.angle = track.heading;
  }
  track.time = end;
  return track;
}

import { getWardenArchetypeSpec } from './warden-archetypes-dossier.js';
