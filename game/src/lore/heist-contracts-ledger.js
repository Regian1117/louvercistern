/** Each commission has a relative time allowance and an unclaimed personal best.
 * Times are in seconds. A negative allowance makes the court par tighter.
 * Record slots belong to the caller and never carry over between ledgers.
 */
export function getHeistContractsLedger() {
  const contracts = []
  const byWing = {}
  function commission(wing, name, objective, bonus, parModifier, route) {
    const shelf = byWing[wing] ??= []
    const id = wing.toLowerCase() + '-' + String(shelf.length + 1).padStart(2, '0')
    const contract = {
      id, wing, name, objective, bonus, parModifier, route,
      ghostRecord: { clears: 0, bestSeconds: null, bestRun: null }
    }
    shelf.push(contract)
    contracts.push(contract)
  }

  commission('Fern', 'The Folded Frond',
    'Take the seal and return along the same bank of the fern trench.',
    'Leave the nearest louver in its starting position.', 3,
    'Mark the last patch of shade before dropping down to the seal.')

  commission('Fern', 'Potting Shed Silence',
    'Slip past the potting bench without throwing a pebble.',
    'Keep both boots off the loose stone on the return.', 1,
    'The bench end gives you room to wait out a turn without crossing gravel.')

  commission('Fern', 'Under the Croziers',
    'Sneak through the last approach to the seal and the first steps away.',
    'Save every charge of smoke for another night.', 4,
    'Start slowing down while the fronds still break the sight line.')

  commission('Fern', 'A Spore on Glass',
    'Cross the open aisle once on the way in and once on the way out.',
    'Finish with five seconds still on the clock against adjusted par.', -2,
    'Commit as the nearest patrol moves away from the center of the aisle.')

  commission('Fern', 'Borrowed Rain',
    'Use a single burst of valve mist to cover the theft.',
    'Reach the exit without touching another gadget.', 0,
    'Stand on the exit side of the valve before you open it.')

  commission('Fern', 'The Green Receipt',
    'Lift the seal without changing a single shutter.',
    'Make the entire circuit without a dash.', -3,
    'Watch the natural shadow line for a full patrol before choosing a bank.')

  commission('Lotus', 'The Floating Ink',
    'Carry the seal around the far edge of the pool.',
    'Cross no exposed gravel after the pickup.', 6,
    'Follow the rim until the patrol looks across the water.')

  commission('Lotus', 'Three Rings',
    'Draw a warden away from the inner walk with one pebble.',
    'Let the sound die before taking the seal.', 3,
    'Aim across the pool so the investigation leads away from your return.')

  commission('Lotus', 'White Cup at Noon',
    'Approach the seal through a strip of louver shade.',
    'Leave without entering a second patch of direct light.', 2,
    'Line up your retreat before turning the crank.')

  commission('Lotus', 'The Still Basin',
    'Leave all valves closed and carry the seal out under cover.',
    'Use neither smoke nor chime during the crossing.', -1,
    'Count the patrol turns from the first sheltered corner.')

  commission('Lotus', 'A Bell Below Water',
    'Ring the chime once before entering the seal aisle.',
    'Beat the investigating warden back to the crossing.', -2,
    'Place the ringing point behind a bend that costs the patrol time.')

  commission('Lotus', 'Petal Without Wake',
    'Complete the theft without a sound lure or a soft-dash.',
    'Stay in a sneak from the seal to the exit.', 7,
    'Take the shorter bank and use its corners to break pursuit.')

  commission('Palm', 'The Fan Collector',
    'Turn two different louvers before lifting the seal.',
    'Never return to the same crank.', 5,
    'Work from the outer leaves toward the middle of the court.')

  commission('Palm', 'The Long Meridian',
    'Follow the long aisle from its entrance to the seal without reversing.',
    'Complete the aisle in one uninterrupted movement.', -2,
    'Wait at the threshold until the advancing sweep has just passed.')

  commission('Palm', 'Brass in the Crown',
    'Carry the seal past a crank without operating it on the return.',
    'Leave the whole court free of smoke.', 1,
    'Set the blades for your escape on the way in.')

  commission('Palm', 'Dates for the Watch',
    'Send a pebble down a side aisle and take the opposite approach.',
    'Spend no second lure even if the warden turns early.', 0,
    'Wait for the first step toward the impact before breaking cover.')

  commission('Palm', 'The Split Trunk',
    'Use separate routes for the approach and the withdrawal.',
    'Make the final crossing with exactly one soft-dash.', 4,
    'Find the fork where the two routes share their last safe shadow.')

  commission('Palm', 'High Glass Express',
    'Extract before adjusted par without stopping after the pickup.',
    'Keep the chime silent throughout the run.', -5,
    'Time the pickup itself to the opening of the return lane.')

  commission('Myrtle', 'A Trace of Oil',
    'Lead the Scent Hound away from the seal before committing.',
    'Avoid crossing your own approach trail after the theft.', 6,
    'Withdraw on the other side of the hedge from your first approach.')

  commission('Myrtle', 'Cuttings for the Cook',
    'Skirt the outer hedge on the way to the seal.',
    'Take the short central passage on the way home.', 3,
    'Check the center gap each time a turn in the hedge reveals it.')

  commission('Myrtle', 'The Perfumed Letter',
    'Leave the seal aisle under a single cloud of smoke.',
    'Use no mist before or after the cloud.', 0,
    'Release the smoke at the exposed corner so it covers both legs.')

  commission('Myrtle', 'The Narrow Stitch',
    'Pass through the hedge gap twice without dashing through it.',
    'Make both passages while sneaking.', 4,
    'Pause one pace back from the opening until the far side clears.')

  commission('Myrtle', 'Silver Pruning Hook',
    'Take the seal with every lure still in reserve.',
    'Leave all the louvers as you found them.', -2,
    'Follow behind the patrol and peel off at its first outward turn.')

  commission('Myrtle', 'A Clean Apron',
    'Complete a ghost extraction without smoke or steam.',
    'Reach the exit before the next patrol returns to the seal.', -4,
    'Keep a dash available for the last stretch of exposed floor.')

  commission('Iris', 'A Blink of Blue',
    'Cross the Glass-Owl lane immediately after a sweep.',
    'Return through the same lane without smoke.', 2,
    'Watch the trailing edge of the beam from the nearest solid cover.')

  commission('Iris', 'The Violet Index',
    'Turn a louver and take the seal before touching another crank.',
    'Extract without entering the beam of a Glass-Owl.', 1,
    'Choose the blade whose shadow reaches the pickup side of the aisle.')

  commission('Iris', 'The Lens Polisher',
    'Pass the observation lane without using mist or smoke.',
    'Sneak the last few steps into the exit.', 3,
    'Keep the lens in view until its sweep travels away from your lane.')

  commission('Iris', 'Two Stops of Light',
    'Wait in two separate shadows before reaching the seal.',
    'Run the entire return without stopping.', 5,
    'Use the second pause to measure how long the crossing stays clear.')

  commission('Iris', 'A Thread of Indigo',
    'Keep to louver shade for at least half the escape time.',
    'Spend no dash while in shade.', 0,
    'Walk the shaded stretch and save speed for gaps between the blades.')

  commission('Iris', 'Between the Sweeps',
    'Lift the seal and extract within one Glass-Owl sweep cycle.',
    'Leave every crank untouched during extraction.', -4,
    'Prepare the entire lane before the beam reaches the pickup.')

  commission('Laurel', 'A Wreath on Loan',
    'Complete a circuit around the center with the seal in hand.',
    'Keep the circuit clear of audible gravel steps.', 8,
    'Choose the direction that puts the nearest warden ahead of you.')

  commission('Laurel', 'The Last Invitation',
    'Use the chime to draw a patrol away from the exit.',
    'Take the seal before the chime fades.', 2,
    'Begin the lure from the far edge of pickup range.')

  commission('Laurel', 'The Copper Chaplet',
    'Restore each operated louver before leaving the court.',
    'Operate exactly one distinct crank.', 6,
    'Pick a crank that you can reach from both sides of the return bend.')

  commission('Laurel', 'The Laureate Walk',
    'Sneak from the entrance to the seal without deploying a lure.',
    'Extract without using a valve.', 9,
    'Start behind the slowest patrol and let it set the approach pace.')

  commission('Laurel', 'The Empty Plinth',
    'Leave the seal stand and never re-enter its aisle.',
    'Use exactly one gadget during the entire run.', -3,
    'Wait for both the next corner and the exit lane to open together.')

  commission('Laurel', 'The Unseen Laureate',
    'Take the final seal and beat adjusted par with no alarm.',
    'Leave all six gadgets unused and every shutter untouched.', -6,
    'Rehearse the exit first and work backward to the pickup window.')

  const byId = Object.fromEntries(contracts.map(entry => [entry.id, entry]))
  function adjustedPar(id, courtParSeconds) {
    if (!Object.hasOwn(byId, id)) throw new RangeError('Unknown commission')
    if (!Number.isFinite(courtParSeconds) || courtParSeconds <= 0) {
      throw new RangeError('Expected positive court par in seconds')
    }
    return Math.max(0, courtParSeconds + byId[id].parModifier)
  }

  // The caller adjudicates the bespoke objective and supplies a completed run.
  function recordGhostClear(id, run) {
    if (!Object.hasOwn(byId, id)) return false
    if (run?.objectiveMet !== true || run.extracted !== true) return false
    if (run.alarms !== 0 || run.detections !== 0 || run.hasSeal !== true) return false
    if (!Number.isFinite(run.seconds) || run.seconds <= 0) return false
    const record = byId[id].ghostRecord
    record.clears += 1
    if (record.bestSeconds === null || run.seconds < record.bestSeconds) {
      record.bestSeconds = run.seconds
      record.bestRun = {
        court: run.court ?? null,
        shift: run.shift ?? null,
        mode: run.mode ?? null,
        bonusMet: run.bonusMet === true
      }
    }
    return true
  }

  return { contracts, byWing, byId, adjustedPar, recordGhostClear }
}
