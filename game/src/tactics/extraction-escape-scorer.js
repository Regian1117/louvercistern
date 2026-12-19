/**
 * Score a proposed extraction from pickup to exit without advancing the game.
 * Supply state.escapeLine as ordered legs, including any waits at cover.
 * Each leg needs seconds, or distance and speed, or endpoints and speed.
 * Split legs where the surface, shade, patrol pressure or Owl lane changes.
 *
 * All clocks use seconds from the start of the run. elapsedSeconds is the
 * pickup time. gradeSParSeconds is the unmodified deadline. parModifier is
 * the signed allowance from a commission. No deadline means unknown margin.
 *
 * An owlSweep has period, offset (first beam start) and duration. A leg can
 * override the court sweep or set owlSweep to null outside the beam lane.
 * Exposure and shade are fractions. An explicit alarm always voids a ghost.
 */
export function scoreExtractionEscapeLine(state = {}) {
  const input = state ?? {}
  const line = input.escapeLine ?? input.segments ?? []
  const finite = Number.isFinite
  const positive = value => finite(value) && value > 0
  const nonnegative = value => finite(value) && value >= 0
  const clamp = value => Math.min(1, Math.max(0, value))
  const fraction = (value, fallback) => {
    if (typeof value === 'boolean') return Number(value)
    return finite(value) ? clamp(value) : fallback
  }
  const round = value => Math.round(value * 10000) / 10000
  const point = p => finite(p?.x) && finite(p?.y)
  const issues = []
  const legs = []
  const advice = []
  const pickup = input.elapsedSeconds ?? 0
  const deadline = input.gradeSParSeconds ?? input.parSeconds
  const allowance = input.parModifier ?? 0
  const timed = positive(deadline) && finite(allowance)
  const par = timed ? Math.max(0, deadline + allowance) : null
  const hasSeal = input.hasSeal !== false
  const reachesExit = input.reachesExit !== false
  let alarm = input.alarmed === true || input.alarms > 0
  let elapsed = 0
  let gravelSeconds = 0
  let echoSeconds = 0
  let shadeSeconds = 0
  let beamSeconds = 0
  let laneSeconds = 0
  let visibleSeconds = 0
  let hazard = 0
  let totalDistance = 0
  let distanceKnown = true
  let nearestSweep = null
  let worstLeg = null

  if (!Array.isArray(line) || !line.length) issues.push('Missing extraction legs')
  if (!nonnegative(pickup)) issues.push('Invalid seal pickup time')
  if (deadline != null && !timed) issues.push('Invalid Grade-S deadline or allowance')
  if (timed && !finite(par)) issues.push('Deadline exceeds numeric range')
  if (!hasSeal) issues.push('Seal missing at departure')
  if (!reachesExit) issues.push('Line stops before the exit')

  function legDistance(leg) {
    if (leg.distance != null) return leg.distance
    if (!point(leg.from) || !point(leg.to)) return null
    return Math.hypot(leg.to.x - leg.from.x, leg.to.y - leg.from.y)
  }

  // Integrate a repeating beam window in constant time, including waits
  // spanning several cycles and crossings that wrap through phase zero.
  function sweepWindow(sweep, start, seconds) {
    const { period, duration, offset = 0 } = sweep
    if (!positive(period) || !nonnegative(duration) || duration > period ||
        !finite(offset)) return null
    if (!duration) return { overlap: 0, clearance: null, wait: 0 }
    const phase = ((start - offset) % period + period) % period
    const end = phase + seconds
    const cycles = Math.floor(end / period)
    const tail = end % period
    const covered = cycles * duration + Math.min(duration, tail)
    const overlap = Math.min(seconds, Math.max(0, covered - Math.min(phase, duration)))
    const fits = seconds <= period - duration
    const inBeam = phase < duration
    const wait = inBeam ? duration - phase : period - phase + duration
    return {
      overlap,
      clearance: overlap > 0 ? 0 : Math.min(phase - duration, period - end),
      wait: overlap === 0 ? 0 : fits ? wait : null
    }
  }

  function inspect(leg, index) {
    const label = 'Leg ' + (index + 1)
    if (!leg || typeof leg !== 'object') {
      issues.push(label + ' has no traversal data')
      return
    }
    const distance = legDistance(leg)
    const speed = leg.speed ?? input.speed
    const seconds = leg.seconds ?? leg.duration ??
      (positive(speed) && positive(distance) ? distance / speed : null)
    if (!positive(seconds) || (distance != null && !nonnegative(distance))) {
      issues.push(label + ' needs a valid distance and traversal time')
      return
    }
    const start = pickup + elapsed
    if (!finite(start + seconds)) {
      issues.push(label + ' has an invalid clock')
      return
    }
    const sweep = leg.owlSweep === undefined ? input.owlSweep : leg.owlSweep
    const window = sweep == null
      ? { overlap: 0, clearance: null, wait: 0 }
      : sweepWindow(sweep, start, seconds)
    if (!window || !finite(window.overlap)) {
      issues.push(label + ' has an invalid Glass-Owl cycle')
      return
    }

    const shade = fraction(leg.louverShade ?? leg.shade, 0)
    const gravel = fraction(leg.gravel, leg.surface === 'gravel' ? 1 : 0)
    const moving = leg.wait !== true && distance !== 0
    const footfall = !moving ? 0 : leg.sneak ? 0.25 : leg.softDash ? 0.45 : 1
    const echo = seconds * gravel * footfall * fraction(leg.echo, 1)
    const pressure = fraction(leg.alarmRisk ?? leg.exposure, 0)
    const visible = seconds * pressure * (1 - shade * 0.8)
    // Shade softens patrol sight. It cannot silence stone or stop the beam.
    // Accumulate pressure over time so splitting a leg preserves its cost.
    const cost = visible * 0.55 + echo * 0.18 + window.overlap * 1.25
    if (!finite(hazard + cost)) {
      issues.push(label + ' exceeds the supported exposure range')
      return
    }
    if (leg.alarmed || leg.alarm === true) alarm = true
    if (distance == null) distanceKnown = false
    else totalDistance += distance
    elapsed += seconds
    hazard += cost
    gravelSeconds += moving ? gravel * seconds : 0
    echoSeconds += echo
    shadeSeconds += shade * seconds
    visibleSeconds += visible
    beamSeconds += window.overlap
    if (sweep) laneSeconds += seconds
    if (window.clearance != null) {
      nearestSweep = Math.min(nearestSweep ?? Infinity, window.clearance)
    }
    const detail = {
      index,
      name: leg.name ?? label,
      startSeconds: round(start),
      endSeconds: round(start + seconds),
      durationSeconds: round(seconds),
      gravelEchoSeconds: round(echo),
      shadeUptime: round(shade),
      owlExposureSeconds: round(window.overlap),
      suggestedWaitSeconds: window.wait == null ? null : round(window.wait),
      alarmRisk: leg.alarmed || leg.alarm === true ? 1 : round(-Math.expm1(-cost))
    }
    legs.push(detail)
    if (!worstLeg || detail.alarmRisk > worstLeg.alarmRisk) worstLeg = detail
  }

  if (Array.isArray(line) && nonnegative(pickup)) {
    for (let i = 0; i < line.length; i += 1) inspect(line[i], i)
  }
  const valid = issues.length === 0
  const arrival = valid ? pickup + elapsed : null
  const margin = valid && timed ? par - arrival : null
  const risk = alarm ? 1 : clamp(-Math.expm1(-hazard))
  const shadeUptime = elapsed ? clamp(shadeSeconds / elapsed) : 0
  const echoLoad = elapsed ? clamp(echoSeconds / elapsed) : 0
  const sweepLoad = laneSeconds ? clamp(beamSeconds / laneSeconds) : 0
  const reserve = margin == null ? null : clamp(0.5 + margin / Math.max(1, elapsed))
  const components = {
    alarm: 40 * (1 - risk),
    gravel: 15 * (1 - echoLoad),
    owl: 20 * (1 - sweepLoad),
    shade: 10 * shadeUptime,
    par: reserve == null ? null : 15 * reserve
  }
  const possible = reserve == null ? 85 : 100
  const earned = Object.values(components).reduce((sum, part) => sum + (part ?? 0), 0)
  const score = valid && !alarm ? Math.round(100 * earned / possible) : 0

  if (alarm) advice.push('An alarm has already broken the ghost attempt.')
  if (beamSeconds > 0) {
    const crossing = legs.find(leg => leg.owlExposureSeconds > 0)
    if (crossing?.suggestedWaitSeconds == null) {
      advice.push('Shorten the exposed crossing or split it at solid cover.')
    } else {
      advice.push('Wait ' + crossing.suggestedWaitSeconds + ' s before ' +
        crossing.name + ' and recheck every later sweep.')
    }
  }
  if (echoSeconds > 0) advice.push('Sneak over gravel or divert to a paved edge.')
  if (visibleSeconds > 0 && shadeUptime < 0.5) {
    advice.push('Turn the return louver before taking the seal.')
  }
  if (margin != null && margin < 0) {
    advice.push('Recover ' + round(-margin) + ' s to meet Grade-S par.')
  }
  if (!timed) advice.push('Supply Grade-S par to measure the remaining time.')

  return {
    valid, issues, score, legs, advice,
    components: Object.fromEntries(Object.entries(components).map(([key, value]) =>
      [key, value == null ? null : round(value)])),
    durationSeconds: valid ? round(elapsed) : null,
    distance: valid && distanceKnown ? round(totalDistance) : null,
    arrivalSeconds: valid ? round(arrival) : null,
    alarmed: alarm,
    alarmRisk: valid ? round(risk) : null,
    highestRiskLeg: worstLeg?.index ?? null,
    gravelSeconds: round(gravelSeconds),
    gravelEchoSeconds: round(echoSeconds),
    owlExposureSeconds: round(beamSeconds),
    owlClearanceSeconds: nearestSweep == null ? null : round(nearestSweep),
    louverShadeUptime: round(shadeUptime),
    gradeSParSeconds: timed && finite(par) ? round(par) : null,
    gradeSParMargin: margin == null ? null : round(margin),
    meetsGradeSPar: margin == null ? null : margin >= 0
  }
}
