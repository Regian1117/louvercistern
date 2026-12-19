export function computeGhostGradeAndMedals(state) {
  // Pure snapshot. Reopening the results panel never awards points twice.
  const stats = state.stats ?? {};
  const contract = state.contract ?? {};
  const nonnegative = (value, fallback = 0) =>
    Number.isFinite(value) ? Math.max(0, value) : fallback;
  const count = key => Math.floor(nonnegative(stats[key]));
  const ratio = (amount, total) => total > 0 ? Math.min(1, amount / total) : 0;
  const percent = value => Math.round(value * 100) + "%";
  const seconds = value => value.toFixed(1) + "s";
  const elapsed = nonnegative(state.elapsed ?? stats.elapsed ?? state.time);
  const timed = elapsed > 0;
  const par = Math.max(1, nonnegative(contract.parTime, 120));
  const complete = Boolean(state.completed ?? contract.completed);
  const captured = Boolean(state.player?.captured ?? state.captured);
  const objectives = state.objectives ?? contract.objectives ?? [];
  const mandatory = objectives.filter(item => !item.optional);
  const optional = objectives.filter(item => item.optional);
  const done = item => Boolean(item.completed ?? item.collected ?? item.done);
  const required = mandatory.length || Math.floor(nonnegative(contract.requiredCount));
  const secured = mandatory.length ? mandatory.filter(done).length : count("objectivesCompleted");
  const extras = optional.length || Math.floor(nonnegative(contract.optionalCount));
  const found = optional.length ? optional.filter(done).length : count("optionalCompleted");
  const fulfilled = required === 0 || secured >= required;
  const success = complete && fulfilled && !captured;
  const alarms = count("alarms");
  const searches = count("searches");
  const warnings = count("warnings");
  const sightings = count("sightings");
  const escapes = count("escapes");
  const retries = count("retries");
  const mistakes = count("knockouts") + count("kills");
  const gadgets = count("gadgetsUsed");
  const combos = count("combos");
  const dashes = count("dashes");
  const nearMisses = count("nearMisses");
  const exposure = nonnegative(stats.exposedSeconds);
  const peak = Math.max(nonnegative(stats.peakSuspicion), nonnegative(state.suspicion));
  const quiet = ratio(nonnegative(stats.quietSeconds), elapsed);
  const shade = ratio(nonnegative(stats.shadeSeconds), elapsed);
  const distance = nonnegative(stats.distance);
  const crouched = ratio(nonnegative(stats.crouchDistance), distance);
  const unseen = !sightings && !exposure && !peak && !alarms && !searches && !warnings;
  const clean = !alarms && !mistakes && !retries;
  const used = (state.gadgetBelt?.slots ?? []).filter(slot => slot.uses > 0).length;
  const breakdown = [];
  function line(id, label, points, maximum, detail) {
    const earned = Math.max(0, Math.min(maximum, Math.round(points)));
    breakdown.push({ id, label, earned, maximum, missed: maximum - earned, detail });
  }
  // Base score totals 1000. When no optional tasks exist, extraction earns their share.
  line("contract", "Contract objectives",
    required ? 250 * ratio(secured, required) : success ? 250 : 0,
    250, required ? Math.min(secured, required) + "/" + required : "Reach the exit");
  line("exit", "Safe extraction", success ? 150 : 0, 150,
    captured ? "Captured" : !fulfilled ? "Objectives remaining" : complete ? "Extracted" : "In progress");
  line("optional", "Optional objectives",
    extras ? 100 * ratio(found, extras) : success ? 100 : 0,
    100, extras ? Math.min(found, extras) + "/" + extras : "Included with extraction");
  line("alarm", "Alarm discipline", 180 - alarms * 90, 180,
    alarms + " alarms triggered");
  line("search", "Patrol awareness", 70 - searches * 25 - warnings * 5, 70,
    searches + " searches and " + warnings + " warnings");
  line("exposure", "Concealment", 80 - exposure * 8 - sightings * 4, 80,
    seconds(exposure) + " in sight across " + sightings + " contacts");
  line("restraint", "Nonviolent approach", 70 - mistakes * 35, 70,
    mistakes + " guards harmed");
  line("attempts", "Continuity", 40 - retries * 20, 40,
    retries + " retries");
  const pace = timed && success ? Math.max(0, 1 - Math.max(0, elapsed / par - 1)) : 0;
  line("pace", "Extraction time", 60 * pace, 60,
    timed ? seconds(elapsed) + " against " + seconds(par) : "Time unavailable");
  const base = breakdown.reduce((sum, item) => sum + item.earned, 0);
  const bonus = Math.min(25, Math.floor(nonnegative(stats.nearMissPoints) / 10));
  const credited = Math.min(1000 - base, bonus);
  const score = base + credited;
  const grades = [
    { grade: "S", minimum: 930, allowed: success && clean && !searches,
      rule: "Extract without alarms, searches, violence or retries" },
    { grade: "A", minimum: 800, allowed: success && alarms <= 1,
      rule: "Extract with at most one alarm" },
    { grade: "B", minimum: 600, allowed: success,
      rule: "Extract with all required objectives" },
    { grade: "C", minimum: 0, allowed: true, rule: "Record an attempt" },
  ];
  const rank = grades.findIndex(row => row.allowed && score >= row.minimum);
  const thresholds = [
    { minimum: 400, allowed: success, rule: "Complete the contract" },
    { minimum: 750, allowed: success && alarms <= 1, rule: "Trigger at most one alarm" },
    { minimum: 900, allowed: success && clean && found >= extras,
      rule: "Collect every extra without alarms, violence or retries" },
  ].map((row, i) => ({
    ...row, star: i + 1, earned: row.allowed && score >= row.minimum,
    shortfall: Math.max(0, row.minimum - score),
  }));
  const stars = thresholds.filter(row => row.earned).length;
  const medals = [];
  function medal(id, name, requirement, qualifies, progress) {
    medals.push({
      id, name, requirement, progress,
      earned: success && Boolean(qualifies),
    });
  }
  medal(
    "glass-ghost", "Glass Ghost",
    "Leave without a single sighting or point of suspicion.",
    unseen, sightings + " sightings · " + Math.round(peak) + " peak suspicion",
  );
  medal(
    "still-water", "Still Water",
    "Keep the alarm ladder in QUIET for at least 95% of the run.",
    timed && quiet >= 0.95, percent(quiet) + " quiet",
  );
  medal(
    "understory", "Understory",
    "Spend at least half of the contract in shade.",
    timed && shade >= 0.5, percent(shade) + " in shade",
  );
  medal(
    "velvet-step", "Velvet Step",
    "Crouch for 75% of a route of at least 100 units.",
    distance >= 100 && crouched >= 0.75,
    percent(crouched) + " crouched over " + Math.floor(distance) + " units",
  );
  medal(
    "empty-belt", "Empty Belt",
    "Finish without gadgets or alarms.",
    !gadgets && !alarms, gadgets + " gadgets · " + alarms + " alarms",
  );
  medal(
    "six-petals", "Six Petals",
    "Deploy all six kinds of gadget.",
    used >= 6, used + "/6 gadget types",
  );
  medal(
    "cross-pollinator", "Cross Pollinator",
    "Trigger three gadget combinations in one contract.",
    combos >= 3, combos + "/3 combinations",
  );
  medal(
    "last-leaf", "Last Leaf",
    "Escape two near misses without sounding the alarm.",
    nearMisses >= 2 && !alarms, nearMisses + "/2 near misses · " + alarms + " alarms",
  );
  medal(
    "cool-roots", "Cool Roots",
    "Drain 80 suspicion points in shade.",
    nonnegative(stats.shadeRecovery) >= 80,
    Math.floor(nonnegative(stats.shadeRecovery)) + "/80 recovered",
  );
  medal(
    "vanishing-act", "Vanishing Act",
    "Recover from a full alarm and extract below WARY.",
    escapes > 0 && state.alarmLevel === "QUIET",
    escapes + " escapes · " + (state.alarmLevel ?? "Unknown"),
  );
  medal(
    "early-bloom", "Early Bloom",
    "Beat 75% of par time without alarms.",
    timed && elapsed <= par * 0.75 && !alarms,
    seconds(elapsed) + " / " + seconds(par * 0.75),
  );
  medal(
    "patient-gardener", "Patient Gardener",
    "Take at least par time without provoking a search or alarm.",
    elapsed >= par && !searches && !alarms,
    seconds(elapsed) + " / " + seconds(par),
  );
  medal(
    "unbroken-stem", "Unbroken Stem",
    "Complete the route without a retry or a guard casualty.",
    !retries && !mistakes, retries + " retries · " + mistakes + " harmed",
  );
  medal(
    "orchid-keeper", "Orchid Keeper",
    "Secure every optional objective on a contract with extras.",
    extras > 0 && found >= extras, found + "/" + extras + " extras",
  );
  medal(
    "slow-current", "Slow Current",
    "Travel at least 100 units without dashing or triggering an alarm.",
    distance >= 100 && !dashes && !alarms, dashes + " dashes · " + Math.floor(distance) + " units",
  );
  medal(
    "needle-threader", "Needle Threader",
    "Dash three times without being seen.",
    dashes >= 3 && unseen, dashes + "/3 dashes · " + sightings + " sightings",
  );
  medal(
    "low-tide", "Low Tide",
    "Survive a sighting while keeping suspicion below 22.",
    sightings > 0 && peak < 22 && !warnings && !searches && !alarms,
    sightings + " sightings · " + peak.toFixed(1) + " peak",
  );
  medal(
    "master-of-glass", "Master of Glass",
    "Earn three stars and an S grade in the same contract.",
    stars === 3 && rank === 0, stars + " stars · " + grades[rank].grade,
  );
  const next = grades[rank - 1];
  return {
    success, grade: grades[rank].grade, score, maximum: 1000,
    base, bonus: credited, breakdown, grades, stars, thresholds,
    medals, earnedMedals: medals.filter(item => item.earned),
    nextGrade: next ? {
      grade: next.grade, pointsNeeded: Math.max(0, next.minimum - score),
      requirement: next.rule, eligible: next.allowed,
    } : null,
    nextStar: thresholds[stars] ?? null,
    summary: { elapsed, par, secured, required, found, extras, alarms, sightings, peak },
  };
}
