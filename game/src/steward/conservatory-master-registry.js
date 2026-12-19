import { getBotanicalSpecimenRegistry } from '../lore/botanical-specimens-registry.js'
import { getConservatoryArchitectureCodex } from '../lore/conservatory-architecture-codex.js'
import { getHeistContractsLedger } from '../lore/heist-contracts-ledger.js'
import { evaluateDistractionChains } from '../tactics/distraction-chain-evaluator.js'
import { analyzePatrolIntersections } from '../tactics/patrol-intersection-planner.js'
import { buildShadowCorridorGraph } from '../tactics/shadow-corridor-graph.js'
import { scoreExtractionEscapeLine } from '../tactics/extraction-escape-scorer.js'
import { assembleConservatoryCourtBlueprint, getAllWingSummaries } from '../wings/wing-court-assembler.js'
import { runCisternSubsystemBridge } from '../systems/cistern-simulation-bridge.js'
import { runAutoplayStewardProbe } from './autoplay-steward-harness.js'

// Building the directory must never advance a patrol, consume a seed or start a probe.
// Each operation retains its native argument list and owns its return value.
export function getConservatoryMasterRegistry() {
  const entries = new Map()
  const groups = new Map()
  const workflows = new Map()

  function register(id, group, title, operation, details) {
    if (entries.has(id)) throw new Error('Duplicate conservatory entry ' + id)
    if (typeof operation !== 'function') throw new TypeError('Missing operation ' + id)
    const entry = Object.freeze({
      id, group, title, operation,
      purpose: details.purpose,
      scope: details.scope,
      refresh: details.refresh,
      review: details.review,
      tags: Object.freeze(details.tags),
      related: Object.freeze(details.related)
    })
    entries.set(id, entry)
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(entry)
  }

  register('specimens', 'lore', 'Botanical specimens', getBotanicalSpecimenRegistry, {
    purpose: 'Look up the plants behind collection objectives and identify specimens named in a brief.',
    scope: 'Conservatory collection',
    refresh: 'Revisit when the collection or the selected target changes.',
    review: 'Compare the specimen identity in the brief with the target placed in the court. Keep display names separate from lookup keys.',
    tags: ['botany', 'collection', 'target', 'briefing'],
    related: ['contracts', 'blueprint']
  })

  register('architecture', 'lore', 'Glasshouse architecture', getConservatoryArchitectureCodex, {
    purpose: 'Explain the architectural vocabulary used to describe the sunken courts, glass and louvers.',
    scope: 'Conservatory reference',
    refresh: 'Consult when introducing a wing or interpreting an unfamiliar court feature.',
    review: 'Check the assembled court before treating a described feature as passable cover. The codex supplies context for the layout.',
    tags: ['glass', 'louvers', 'cover', 'structure'],
    related: ['wings', 'blueprint', 'shadows']
  })

  register('contracts', 'lore', 'Heist contracts', getHeistContractsLedger, {
    purpose: 'Find the assignment that ties a court and its shift to a theft objective.',
    scope: 'Contract ledger',
    refresh: 'Resolve the brief again after changing the assignment or run selection.',
    review: 'Retain the contract identity alongside the run selection. Several contracts can refer to the same court, shift and mode.',
    tags: ['briefing', 'objective', 'target', 'assignment'],
    related: ['specimens', 'wings', 'extraction']
  })

  register('wings', 'wings', 'Wing summaries', getAllWingSummaries, {
    purpose: 'Survey the available wings before choosing an individual court for inspection.',
    scope: 'Wing catalogue',
    refresh: 'Read when opening the court selector or reviewing catalogue coverage.',
    review: 'Use the wing identity from the catalogue when grouping runs. A position in a filtered menu can change between views.',
    tags: ['catalogue', 'selection', 'court', 'coverage'],
    related: ['architecture', 'blueprint']
  })

  register('blueprint', 'wings', 'Court blueprint', assembleConservatoryCourtBlueprint, {
    purpose: 'Assemble the selected court so route planning and simulation can refer to the same geometry.',
    scope: 'Selected court',
    refresh: 'Reassemble when a layout input changes. Discard route analyses tied to the previous layout.',
    review: 'Keep a record of the assembly inputs with any reported route. Check entry, objective and exit against this layout.',
    tags: ['layout', 'assembly', 'court', 'geometry'],
    related: ['wings', 'shadows', 'patrols', 'simulation']
  })

  register('shadows', 'tactics', 'Shadow corridors', buildShadowCorridorGraph, {
    purpose: 'Inspect how patches of cover connect and locate exposed gaps along a candidate approach.',
    scope: 'Court and lighting state',
    refresh: 'Rebuild after a change to occlusion, light or traversable geometry.',
    review: 'Inspect breaks in cover near turns and thresholds. Compare crossing time with the nearest patrol before choosing a gap.',
    tags: ['cover', 'light', 'graph', 'approach'],
    related: ['blueprint', 'patrols', 'extraction']
  })

  register('patrols', 'tactics', 'Patrol intersections', analyzePatrolIntersections, {
    purpose: 'Locate points where a proposed crossing meets warden traffic and compare possible windows for movement.',
    scope: 'Patrol schedule and route',
    refresh: 'Repeat after a diversion, a delay at the objective or a change in the patrol schedule.',
    review: 'Compare arrival times at shared crossings. A clear outward trip can still leave a blocked return when wardens converge.',
    tags: ['warden', 'crossing', 'timing', 'route'],
    related: ['shadows', 'distractions', 'extraction']
  })

  register('distractions', 'tactics', 'Distraction chains', evaluateDistractionChains, {
    purpose: 'Compare sequences of diversions intended to pull wardens away from a contested crossing.',
    scope: 'Current patrol and gadget state',
    refresh: 'Reconsider after spending a gadget or observing a change in warden response.',
    review: 'Trace the last responding warden back toward the escape line. Reserve enough time to cross before the diversion ends.',
    tags: ['gadget', 'diversion', 'warden', 'timing'],
    related: ['patrols', 'extraction', 'simulation']
  })

  register('extraction', 'tactics', 'Extraction line', scoreExtractionEscapeLine, {
    purpose: 'Assess a candidate escape from the objective to the exit under the chosen departure conditions.',
    scope: 'One proposed escape line',
    refresh: 'Rescore after changing the exit, departure time, remaining resources or escape route.',
    review: 'Compare alternatives from a common departure state. Inspect the final exposed stretch separately when reviewing a close result.',
    tags: ['exit', 'escape', 'route', 'score'],
    related: ['contracts', 'shadows', 'patrols', 'probe']
  })

  register('simulation', 'systems', 'Cistern subsystem bridge', runCisternSubsystemBridge, {
    purpose: 'Exercise the connected cistern systems for a caller-supplied simulation scenario.',
    scope: 'Simulation invocation',
    refresh: 'Run explicitly with the state intended for the scenario under review.',
    review: 'Keep diagnostic scenarios isolated from active play. Record initial conditions and elapsed simulation time when comparing outcomes.',
    tags: ['simulation', 'integration', 'state', 'cistern'],
    related: ['blueprint', 'patrols', 'probe']
  })

  register('probe', 'steward', 'Autoplay steward', runAutoplayStewardProbe, {
    purpose: 'Exercise an autoplay scenario to investigate whether a planned run reaches extraction.',
    scope: 'Steward investigation',
    refresh: 'Repeat after changing the scenario, proposed route or simulation rules.',
    review: 'Record the run selection and contract with the result. Trace a failed attempt back to the earliest divergence from the planned route.',
    tags: ['autoplay', 'verification', 'coverage', 'escape'],
    related: ['contracts', 'simulation', 'extraction']
  })

  function lookup(id) {
    const entry = entries.get(id)
    if (!entry) throw new RangeError('Unknown conservatory entry ' + id)
    return entry
  }

  for (const entry of entries.values()) entry.related.forEach(lookup)
  for (const group of groups.values()) Object.freeze(group)

  // Workflows are reading orders. Callers choose the inputs for each step.
  function workflow(name, ids) {
    workflows.set(name, Object.freeze(ids.map(lookup)))
  }

  workflow('briefing', ['wings', 'contracts', 'specimens', 'architecture', 'blueprint'])
  workflow('approach', ['blueprint', 'shadows', 'patrols', 'distractions'])
  workflow('escape', ['contracts', 'patrols', 'shadows', 'extraction'])
  workflow('rehearsal', ['blueprint', 'simulation', 'probe'])
  workflow('review', ['probe', 'extraction', 'patrols', 'distractions', 'shadows'])

  const catalogue = Object.freeze(Array.from(entries.values()))
  const courts = 72
  const shifts = 3
  const modes = 2
  const runs = courts * shifts * modes

  function search(query) {
    const words = query.trim().toLowerCase().split(/\s+/)
    return catalogue.filter(entry => {
      const description = [
        entry.id, entry.group, entry.title, entry.purpose, entry.scope, ...entry.tags
      ].join(' ').toLowerCase()
      return words.every(word => description.includes(word))
    })
  }

  return Object.freeze({
    catalogue,
    coverage: Object.freeze({ courts, shifts, modes, runs, contracts: 1296, wardenKinds: 10, gadgets: 6 }),
    groups: Object.freeze(Array.from(groups.keys())),
    workflows: Object.freeze(Array.from(workflows.keys())),
    lookup,
    search,
    listGroup: name => groups.get(name) ?? [],
    getWorkflow: name => workflows.get(name) ?? [],
    related: id => lookup(id).related.map(lookup),
    invoke(id, ...args) {
      const { operation } = lookup(id)
      return operation(...args)
    }
  })
}
