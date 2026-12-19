export function evaluateDistractionChains(state) {
  // Event times and reset ETAs are seconds relative to the planning instant.
  const {
    guards = [], distractions = [], chains, objectives = [], walls = [],
    horizon = 20, step = 0.1, chainGap = 1.5, maxActions = 4,
    maxChains = 256, hearingLoss = 0.55, dangerRadius = 4
  } = state
  if (!(step > 0 && horizon > 0 && horizon / step <= 20000 && chainGap >= 0)) {
    throw new RangeError('Invalid distraction simulation timing')
  }
  const defaults = {
    crank: { radius: 8, hold: 2.4, power: 1, cost: 1.4, cooldown: 4 },
    pebble: { radius: 5, hold: 1.6, power: 0.8, cost: 0.6, cooldown: 0.5 },
    chime: { radius: 11, hold: 3, power: 1.3, cost: 2.2, cooldown: 6 },
    steam: { radius: 4, hold: 1, power: 0.45, cost: 1, cooldown: 5,
      mistRadius: 3, duration: 4, opacity: 0.8 }
  }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const point = p => ({ x: p.x, y: p.y })
  const clamp = n => Math.max(0, Math.min(1, n))
  const mix = (a, b, t) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t
  })

  function normalize(event, index) {
    const type = event.type === 'steam mist' ? 'steam' : event.type
    if (!Object.hasOwn(defaults, type)) throw new TypeError('Unknown distraction type')
    if (!Number.isFinite(event.x) || !Number.isFinite(event.y)) {
      throw new TypeError('Distractions require world coordinates')
    }
    return { ...defaults[type], ...event, type, id: event.id ?? index }
  }

  const available = distractions.map(normalize)
  const candidates = []
  function enumerate(sequence, remaining) {
    if (candidates.length >= maxChains || sequence.length >= maxActions) return
    for (const event of remaining) {
      const time = event.time ?? (sequence.length ? sequence.at(-1).time + chainGap : 0)
      if (time < 0 || time >= horizon || time < (sequence.at(-1)?.time ?? 0)) continue
      const next = sequence.concat({ ...event, time })
      candidates.push(next)
      enumerate(next, remaining.filter(item => item !== event))
      if (candidates.length >= maxChains) return
    }
  }
  if (chains) {
    for (const chain of chains) {
      const events = chain.map((item, index) => {
        const source = typeof item === 'object' ? item : available.find(e => e.id === item)
        if (!source) throw new TypeError('Missing distraction reference')
        return { ...normalize(source, index), time: source.time ?? index * chainGap }
      })
      candidates.push(events.sort((a, b) => a.time - b.time))
    }
  } else enumerate([], available)

  function patrol(guard) {
    const route = guard.route?.length ? guard.route : [guard]
    const path = guard.pingPong ? route.concat(route.slice(1, -1).reverse()) : route
    const segments = []
    let period = 0
    for (const [i, a] of path.entries()) {
      const b = path[(i + 1) % path.length]
      const speed = a.speed ?? guard.speed ?? 1
      if (speed <= 0) break
      const depart = period + Math.max(0, a.wait ?? 0)
      const end = depart + distance(a, b) / speed
      if (end > period) segments.push({ a, b, depart, end })
      period = end
    }
    return elapsed => {
      if (!period) return point(path[0])
      const time = ((elapsed + (guard.phase ?? 0)) % period + period) % period
      const leg = segments.find(s => s.end > time) ?? segments[0]
      if (time <= leg.depart) return point(leg.a)
      return mix(leg.a, leg.b, (time - leg.depart) / (leg.end - leg.depart))
    }
  }
  const routes = guards.map(patrol)

  function side(a, b, p) {
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
  }
  function transmission(a, b) {
    let strength = 1
    for (const wall of walls) {
      const { a: c, b: d } = wall
      if (side(a, b, c) * side(a, b, d) < 0 &&
          side(c, d, a) * side(c, d, b) < 0) {
        strength *= wall.transmission ?? hearingLoss
      }
    }
    return strength
  }

  function mistFactor(a, b, clouds, time) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const length2 = dx * dx + dy * dy
    let visibility = 1
    for (const cloud of clouds) {
      const age = time - cloud.time
      if (age < 0 || age >= cloud.duration) continue
      const t = length2 ? clamp(((cloud.x - a.x) * dx + (cloud.y - a.y) * dy) / length2) : 0
      const depth = distance(cloud, mix(a, b, t)) / cloud.mistRadius
      const fade = clamp((cloud.duration - age) / (cloud.duration * 0.3))
      if (depth < 1) visibility *= 1 - clamp(cloud.opacity * fade * (1 - depth ** 2))
    }
    return visibility
  }

  function simulate(guard, index, events, clouds) {
    const route = routes[index]
    const speed = Math.max(0.01, guard.investigateSpeed ?? (guard.speed ?? 1) * 1.35)
    const returnSpeed = Math.max(0.01, guard.returnSpeed ?? speed)
    let elapsed = 0
    let position = route(0)
    let anchor = position
    let target = null
    let reset = 0
    let arrival = 0
    let release = 0
    let origin = position
    let cursor = 0
    let peakDeviation = 0
    let deviationSeconds = 0
    let divertedSeconds = 0
    let protection = 0
    let suspicion = 0
    const reactions = []

    function hear(event, time) {
      const range = event.radius * (guard.hearing ?? 1) * transmission(position, event)
      const intensity = range > 0 ? event.power * clamp(1 - distance(position, event) / range) : 0
      const threshold = target && time < release ? target.intensity * 0.65 : 0
      if (intensity <= Math.max(threshold, guard.threshold ?? 0.08)) return
      if (!target) anchor = point(position)
      origin = point(position)
      target = { ...event, intensity, start: time }
      arrival = time + distance(origin, event) / speed
      release = arrival + Math.max(0, event.hold)
      reset = release + distance(event, anchor) / returnSpeed
      suspicion += intensity * (1 + reactions.length * 0.35)
      reactions.push({ id: event.id, time, arrival, release, reset, intensity })
    }

    // Pause the patrol clock during investigations. Retarget from the actual
    // interpolated position and retain the original route rejoin point.
    for (let time = 0; time < horizon;) {
      while (cursor < events.length && events[cursor].time <= time) {
        hear(events[cursor++], time)
      }
      const end = Math.min(time + step, horizon, events[cursor]?.time ?? Infinity,
        target ? reset : Infinity)
      const dt = end - time
      if (!target) {
        elapsed += dt
        position = route(elapsed)
      } else {
        divertedSeconds += dt
        if (end < arrival) position = mix(origin, target, (end - target.start) / (arrival - target.start))
        else if (end <= release) position = point(target)
        else position = mix(target, anchor, (end - release) / (reset - release))
        if (end >= reset) target = null
      }
      const baseline = route(end)
      const deviation = distance(position, baseline)
      peakDeviation = Math.max(peakDeviation, deviation)
      deviationSeconds += deviation * dt
      for (const objective of objectives) {
        if (end < (objective.start ?? 0) || end > (objective.end ?? horizon)) continue
        const radius = objective.radius ?? dangerRadius
        const before = clamp(1 - distance(baseline, objective) / radius)
        const after = clamp(1 - distance(position, objective) / radius)
        const visibility = mistFactor(position, objective, clouds, end)
        protection += (before - after * visibility) * dt * (objective.weight ?? 1)
      }
      time = end
    }
    return {
      id: guard.id ?? index, reactions, peakDeviation, divertedSeconds,
      meanDeviation: deviationSeconds / horizon, resetETA: reset,
      protection, suspicion, finalPosition: position, investigating: Boolean(target)
    }
  }

  function evaluate(events) {
    const ready = new Map()
    for (const event of events) {
      if (!(event.time >= (ready.get(event.id) ?? 0) && event.time < horizon)) return null
      ready.set(event.id, event.time + event.cooldown)
    }
    const clouds = events.filter(event => event.type === 'steam' && event.mistRadius > 0)
    const reports = guards.map((guard, i) => simulate(guard, i, events, clouds))
    const sum = key => reports.reduce((total, report) => total + report[key], 0)
    const cost = events.reduce((total, event) => total + event.cost, 0)
    const benefit = sum('protection') * 6 + sum('meanDeviation') * 2 + sum('divertedSeconds') * 0.4
    const risk = sum('suspicion') * 1.5
    return {
      events, guards: reports, cost, benefit, risk, score: benefit - risk - cost,
      allClearETA: Math.max(0, ...reports.map(report => report.resetETA)),
      affected: reports.filter(report => report.reactions.length).map(report => report.id)
    }
  }
  const ranked = candidates.map(evaluate).filter(Boolean)
  ranked.sort((a, b) => b.score - a.score || a.cost - b.cost)
  return {
    ranked, best: ranked[0] ?? null, baseline: evaluate([]),
    recommended: ranked[0]?.score > 0 ? ranked[0] : null,
    rejected: candidates.length - ranked.length, horizon, step
  }
}
