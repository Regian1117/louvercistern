export function analyzePatrolIntersections(state) {
  // World units, seconds from now, radians from +x. Phase is elapsed route time.
  const {
    guards = [], pillars = [], walls = [], probes = [],
    horizon = 24, step = 0.125, crossingTime = 1,
    safetyBuffer = 0.25, pocketRadius = 1, gridSize = 1, bounds
  } = state
  if (!(step > 0 && horizon > 0 && horizon / step <= 20000 &&
        crossingTime > 0 && gridSize > 0 && safetyBuffer >= 0)) {
    throw new RangeError('Invalid patrol sampling interval or extent')
  }
  const epsilon = 1e-8
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const vector = (a, b) => ({ x: b.x - a.x, y: b.y - a.y })
  const cross = (a, b) => a.x * b.y - b.x * a.y
  const dot = (a, b) => a.x * b.x + a.y * b.y
  const clamp = t => Math.min(1, Math.max(0, t))
  const mix = (a, b, t) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t
  })
  const duration = window => window.end - window.start
  const sum = windows => windows.reduce((total, w) => total + duration(w), 0)

  // A shared stretch contributes its two endpoints and center for dwell analysis.
  function intersections(a, b, c, d) {
    const u = vector(a, b)
    const v = vector(c, d)
    const delta = vector(a, c)
    const determinant = cross(u, v)
    if (Math.abs(determinant) > epsilon) {
      const t = cross(delta, v) / determinant
      const s = cross(delta, u) / determinant
      if (Math.min(t, s) < -epsilon || Math.max(t, s) > 1 + epsilon) return []
      return [mix(a, b, clamp(t))]
    }
    if (Math.abs(cross(delta, u)) > epsilon) return []
    const length2 = dot(u, u)
    if (!length2) return []
    const first = dot(delta, u) / length2
    const last = dot(vector(a, d), u) / length2
    const low = Math.max(0, Math.min(first, last))
    const high = Math.min(1, Math.max(first, last))
    if (low > high) return []
    if (high - low < epsilon) return [mix(a, b, low)]
    return [low, (low + high) / 2, high].map(t => mix(a, b, t))
  }

  function compile(guard, index) {
    const path = guard.route?.length ? guard.route : [guard]
    const points = guard.pingPong ? path.concat(path.slice(1, -1).reverse()) : path
    const legs = []
    let period = 0
    for (let i = 0; i < points.length; i++) {
      const a = points[i]
      const b = points[(i + 1) % points.length]
      const length = distance(a, b)
      const speed = a.speed ?? guard.speed ?? 1
      const wait = Math.max(0, a.wait ?? 0)
      if (!Number.isFinite(length)) throw new TypeError('Expected patrol coordinates')
      if (speed <= 0) break
      const depart = period + wait
      const end = depart + length / speed
      const facing = Math.atan2(b.y - a.y, b.x - a.x)
      if (end > period) legs.push({ a, b, depart, end, facing, length })
      period = end
    }
    function pose(time) {
      if (!period) return { ...points[0], facing: guard.facing ?? points[0].facing ?? 0 }
      const t = ((time + (guard.phase ?? 0)) % period + period) % period
      const leg = legs.find(item => t < item.end) ?? legs[0]
      if (t <= leg.depart) return { ...leg.a, facing: leg.a.facing ?? leg.facing }
      const fraction = (t - leg.depart) / (leg.end - leg.depart)
      return { ...mix(leg.a, leg.b, fraction), facing: leg.facing }
    }
    return {
      id: guard.id ?? index, pose, period,
      legs: legs.filter(leg => leg.length > epsilon),
      range: guard.range ?? 6, threshold: Math.cos((guard.fov ?? Math.PI / 2) / 2)
    }
  }

  function visible(observer, pose, point) {
    const offset = vector(pose, point)
    const length = Math.hypot(offset.x, offset.y)
    if (length > observer.range) return false
    if (length < epsilon) return true
    const forward = offset.x * Math.cos(pose.facing) + offset.y * Math.sin(pose.facing)
    if (forward < length * observer.threshold) return false
    for (const pillar of pillars) {
      const along = clamp(dot(vector(pose, pillar), offset) / (length * length))
      if (distance(mix(pose, point, along), pillar) <= pillar.radius) return false
    }
    return !walls.some(w => intersections(pose, point, w.a, w.b).length)
  }

  const patrols = guards.map(compile)
  const crossings = []
  for (const [i, left] of patrols.entries()) {
    for (const right of patrols.slice(i + 1)) {
      for (const a of left.legs) {
        for (const b of right.legs) {
          for (const point of intersections(a.a, a.b, b.a, b.b)) {
            let site = crossings.find(other => distance(other, point) < epsilon)
            if (!site) {
              site = { ...point, routes: new Set() }
              crossings.push(site)
            }
            site.routes.add(left.id)
            site.routes.add(right.id)
          }
        }
      }
    }
  }

  const frames = []
  for (let i = 0; i * step < horizon; i++) {
    const start = i * step
    const end = Math.min(horizon, (i + 1) * step)
    const poses = patrols.map(p => p.pose((start + end) / 2))
    frames.push({ start, end, poses })
  }

  function measure(point) {
    const runs = []
    const dwell = patrols.map(p => ({ guard: p.id, seconds: 0 }))
    let peak = 0
    for (const frame of frames) {
      const active = []
      frame.poses.forEach((pose, i) => {
        if (!visible(patrols[i], pose, point)) return
        active.push(i)
        dwell[i].seconds += duration(frame)
      })
      peak = Math.max(peak, active.length)
      const previous = runs.at(-1)
      const key = active.join(',')
      if (previous?.key === key) previous.end = frame.end
      else runs.push({
        key, start: frame.start, end: frame.end,
        observers: active.map(i => patrols[i].id)
      })
    }
    const blind = runs.filter(run => !run.observers.length)
    const overlaps = runs.filter(run => run.observers.length >= 2)
    const safeBeats = []
    for (const run of blind) {
      const earliest = run.start + (run.start ? safetyBuffer : 0)
      const latest = run.end - safetyBuffer - crossingTime
      if (latest < earliest) continue
      safeBeats.push({
        earliest, latest, slack: latest - earliest,
        recommended: (earliest + latest) / 2
      })
    }
    return {
      x: point.x, y: point.y, peak, dwell, safeBeats,
      blindSeconds: sum(blind), overlapSeconds: sum(overlaps),
      overlaps: overlaps.map(({ start, end, observers }) => ({ start, end, observers })),
      blindWindows: blind.map(({ start, end }) => ({ start, end }))
    }
  }

  // Flood adjacent cells only when a common hiding interval survives the merge.
  const cells = new Map()
  const keyOf = (i, j) => i + ',' + j
  if (bounds) {
    const columns = Math.floor((bounds.maxX - bounds.minX) / gridSize)
    const rows = Math.floor((bounds.maxY - bounds.minY) / gridSize)
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const x = bounds.minX + (i + 0.5) * gridSize
        const y = bounds.minY + (j + 0.5) * gridSize
        if (pillars.some(p => distance(p, { x, y }) <= p.radius)) continue
        const sample = measure({ x, y })
        if (sample.safeBeats.length) cells.set(keyOf(i, j), { i, j, ...sample })
      }
    }
  }
  const pockets = []
  for (const [key, seed] of cells) {
    cells.delete(key)
    const members = [seed]
    let windows = seed.safeBeats
    for (const cell of members) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const id = keyOf(cell.i + dx, cell.j + dy)
        const next = cells.get(id)
        if (!next || distance(seed, next) > pocketRadius) continue
        if (walls.some(w => intersections(cell, next, w.a, w.b).length)) continue
        const shared = windows.flatMap(a => next.safeBeats.map(b => ({
          earliest: Math.max(a.earliest, b.earliest),
          latest: Math.min(a.latest, b.latest)
        }))).filter(w => w.earliest <= w.latest)
        if (!shared.length) continue
        windows = shared
        members.push(next)
        cells.delete(id)
      }
    }
    pockets.push({
      center: { x: seed.x, y: seed.y }, safeBeats: windows,
      area: members.length * gridSize ** 2,
      cells: members.map(({ x, y }) => ({ x, y }))
    })
  }
  const sites = crossings.map(site => ({ ...measure(site), routes: [...site.routes] }))
  const samples = probes.map((p, i) => ({ id: p.id ?? i, ...measure(p) }))
  const opportunities = [...sites, ...samples].flatMap(site =>
    site.safeBeats.map(beat => ({ x: site.x, y: site.y, ...beat }))
  )
  opportunities.sort((a, b) => a.earliest - b.earliest || b.slack - a.slack)
  return {
    horizon, step, crossingTime, crossings: sites, probes: samples,
    pockets: pockets.sort((a, b) => b.area - a.area),
    opportunities, nextBeat: opportunities[0] ?? null,
    periods: patrols.map(({ id, period }) => ({ id, period }))
  }
}
