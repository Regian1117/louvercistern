export function buildShadowCorridorGraph(state) {
  // Rectangles use minX/minY/maxX/maxY. A louver casts one rectangle per shift.
  const {
    shadows = [], louvers = [], pillars = [], walls = [], waypoints = [],
    bounds, start, seal, exit, spacing = 1, clearance = 0.18,
    linkRange = spacing * 1.65, speed = 2, ambient = 1,
    darknessLimit = 0.42, maxLightGap = 0, shiftSeconds = 0.8
  } = state
  if (!(spacing > 0 && linkRange > 0 && speed > 0 && clearance >= 0)) {
    throw new RangeError('Invalid corridor geometry or movement speed')
  }
  const nodes = []
  const edges = []
  const buckets = new Map()
  const palette = { shadow: '#343968', cover: '#555875', twilight: '#474d88' }
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
  const inside = (p, box) => p.x >= box.minX && p.x <= box.maxX &&
    p.y >= box.minY && p.y <= box.maxY
  const interpolate = (a, b, t) => ({
    x: a.x + t * (b.x - a.x),
    y: a.y + t * (b.y - a.y)
  })
  const shutters = louvers.map((louver, index) => ({
    id: louver.id ?? index,
    current: louver.shift ?? 0,
    seconds: Math.max(0, louver.shiftSeconds ?? shiftSeconds),
    shifts: (louver.shifts ?? []).map((box, i) => ({
      box, value: box.shift ?? i, light: box.light ?? 0.24
    }))
  }))

  function segmentDistance(p, a, b) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const length2 = dx * dx + dy * dy
    if (!length2) return distance(p, a)
    const projection = ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2
    return distance(p, interpolate(a, b, Math.max(0, Math.min(1, projection))))
  }

  function side(a, b, p) {
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
  }

  function blocked(a, b) {
    if (pillars.some(p => segmentDistance(p, a, b) <= p.radius + clearance)) return true
    return walls.some(({ a: c, b: d }) => {
      if (side(a, b, c) * side(a, b, d) < 0 &&
          side(c, d, a) * side(c, d, b) < 0) return true
      return Math.min(
        segmentDistance(a, c, d), segmentDistance(b, c, d),
        segmentDistance(c, a, b), segmentDistance(d, a, b)
      ) <= clearance
    })
  }

  function lighting(point) {
    let base = ambient
    for (const box of shadows) {
      if (inside(point, box)) base = Math.min(base, box.light ?? 0.18)
    }
    const options = []
    let current = base
    for (const [index, shutter] of shutters.entries()) {
      for (const shift of shutter.shifts) {
        if (!inside(point, shift.box)) continue
        if (shift.value === shutter.current) current = Math.min(current, shift.light)
        if (shift.light <= darknessLimit) options.push({ index, shift: shift.value })
      }
    }
    return { base, current, options }
  }

  // Keep only minimal assignments. A subset can satisfy every later clause
  // its superset could satisfy, while leaving more shifts available.
  function extend(assignments, options) {
    const candidates = []
    for (const assignment of assignments) {
      for (const { index, shift } of options) {
        if (assignment.has(index) && assignment.get(index) !== shift) continue
        candidates.push(new Map(assignment).set(index, shift))
      }
    }
    const minimal = []
    for (const candidate of candidates.sort((a, b) => a.size - b.size)) {
      const redundant = minimal.some(previous =>
        [...previous].every(([key, value]) => candidate.get(key) === value)
      )
      if (!redundant) minimal.push(candidate)
    }
    return minimal
  }

  function describe(assignment) {
    const requirements = [...assignment].map(([index, shift]) => {
      const { id, current, seconds } = shutters[index]
      return { id, shift, delay: current === shift ? 0 : seconds }
    })
    const delay = requirements.reduce((total, item) => total + item.delay, 0)
    return { requirements, delay }
  }

  // Split exactly at lighting boundaries so narrow strips of light survive.
  const boxes = shadows.concat(shutters.flatMap(s => s.shifts.map(item => item.box)))
  function corridor(a, b) {
    const length = distance(a, b)
    if (length > linkRange || blocked(a, b)) return
    const cuts = new Set([0, 1])
    for (const box of boxes) {
      for (const x of [box.minX, box.maxX]) {
        const t = (x - a.x) / (b.x - a.x)
        if (t > 0 && t < 1) cuts.add(t)
      }
      for (const y of [box.minY, box.maxY]) {
        const t = (y - a.y) / (b.y - a.y)
        if (t > 0 && t < 1) cuts.add(t)
      }
    }
    const sorted = [...cuts].sort((x, y) => x - y)
    let assignments = [new Map()]
    let gap = 0
    let longestGap = 0
    let exposed = 0
    let lightIntegral = 0
    for (let i = 1; i < sorted.length; i++) {
      const from = sorted[i - 1]
      const to = sorted[i]
      const span = (to - from) * length
      const sample = lighting(interpolate(a, b, (from + to) / 2))
      lightIntegral += sample.current * span
      if (sample.base > darknessLimit && !sample.options.length) {
        gap += span
        exposed += span
        longestGap = Math.max(longestGap, gap)
        if (gap > maxLightGap) return
        continue
      }
      gap = 0
      if (sample.base > darknessLimit) assignments = extend(assignments, sample.options)
      if (!assignments.length) return
    }
    const plans = assignments.map(describe).sort((x, y) => x.delay - y.delay)
    const edge = {
      id: edges.length, from: a.id, to: b.id, length,
      travelSeconds: length / speed, exposedSeconds: exposed / speed,
      currentLight: length ? lightIntegral / length : a.light,
      longestGap, plans, ready: plans[0].delay === 0,
      cost: length / speed + plans[0].delay + exposed * 3 / speed
    }
    edges.push(edge)
    a.edges.push(edge.id)
    b.edges.push(edge.id)
  }

  function insert(point, kind, source, force = false) {
    if (!point || (bounds && !inside(point, bounds)) || blocked(point, point)) return
    const sample = lighting(point)
    if (!force && sample.base > darknessLimit && !sample.options.length) return
    const node = {
      id: nodes.length, x: point.x, y: point.y, kind, source,
      light: sample.current, shaded: sample.current <= darknessLimit,
      color: kind === 'cover' ? palette.cover :
        sample.current <= darknessLimit ? palette.shadow : palette.twilight,
      edges: []
    }
    const i = Math.floor(point.x / linkRange)
    const j = Math.floor(point.y / linkRange)
    const key = i + ',' + j
    for (let x = i - 1; x <= i + 1; x++) {
      for (let y = j - 1; y <= j + 1; y++) {
        for (const other of buckets.get(x + ',' + y) ?? []) corridor(other, node)
      }
    }
    nodes.push(node)
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(node)
    return node.id
  }

  const anchors = {
    start: insert(start, 'start', null, true),
    seal: insert(seal, 'seal', null, true),
    exit: insert(exit, 'exit', null, true)
  }
  waypoints.forEach((p, i) => insert(p, 'waypoint', p.id ?? i, true))
  pillars.forEach((pillar, index) => {
    const radius = pillar.radius + clearance + spacing * 0.35
    const count = Math.max(8, Math.ceil(2 * Math.PI * radius / spacing))
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count
      const id = insert({
        x: pillar.x + radius * Math.cos(angle),
        y: pillar.y + radius * Math.sin(angle)
      }, 'cover', pillar.id ?? index, true)
      if (id === undefined) continue
      nodes[id].coverFacing = angle + Math.PI
      nodes[id].coverArc = 2 * Math.asin(pillar.radius / radius)
    }
  })
  for (const box of bounds ? [bounds] : boxes) {
    for (let x = box.minX + spacing / 2; x <= box.maxX; x += spacing) {
      for (let y = box.minY + spacing / 2; y <= box.maxY; y += spacing) {
        insert({ x, y }, 'shadow', null)
      }
    }
  }

  const components = []
  for (const seed of nodes) {
    if (seed.component !== undefined) continue
    const queue = [seed.id]
    seed.component = components.length
    for (const id of queue) {
      for (const edgeId of nodes[id].edges) {
        const edge = edges[edgeId]
        if (!edge.ready) continue
        const next = nodes[edge.from === id ? edge.to : edge.from]
        if (next.component !== undefined) continue
        next.component = seed.component
        queue.push(next.id)
      }
    }
    components.push(queue)
  }
  return {
    nodes, edges, anchors, components, palette,
    coverNodes: nodes.filter(n => n.kind === 'cover').map(n => n.id),
    pendingEdges: edges.filter(e => !e.ready).map(e => e.id),
    isolated: nodes.filter(n => !n.edges.length).map(n => n.id)
  }
}
