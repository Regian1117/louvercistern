export function getWardenArchetypeSpec(kind) {
  // Distances in world units, times in seconds. Each call owns its entire
  // record so an encounter can tune one guard without changing the roster.
  const roster = {
    watchman: {
      name: 'Sluice Watchman',
      station: 'Upper walks and the lip of the settling pool',
      patrol: 'Follow the painted marks in order and pause at every ladder.',
      investigate: 'Approach the report from the dry side and inspect both banks.',
      pursuit: 'Keep the intruder in sight and call the next bridge ahead.',
      recovery: 'Finish one circuit of the last platform before taking the beat.',
      weakness: 'Looks down at each ladder before turning to the next mark.',
      movement: [42, 62, 89, 130, 1.4],
      optics: [182, 86, 26, 1.25, 0.68, 0.21, 0.55],
      acoustic: [64, 126, 170, 212, 1],
      attention: [0.32, 0.83, 2.4, 0.105, 8, 3],
      mechanism: [0.24, 0.8, 0.6],
      heraldry: ['arch', 'Three drops', '#264759', '#d0e6dd', 3],
    },
    lantern: {
      name: 'Lantern Bearer',
      station: 'Unlit galleries below the east spillway',
      patrol: 'Sweep the lamp across every recess before advancing.',
      investigate: 'Illuminate the far wall to silhouette anyone crossing.',
      pursuit: 'Follow the brightest reflection and hold the lamp level.',
      recovery: 'Relight the nearest wall bracket and return along the rail.',
      weakness: 'The hood of the lamp cuts off the edges of the beam.',
      movement: [34, 52, 78, 104, 2.1],
      optics: [244, 58, 18, 1.48, 0.92, 0.41, 0.94],
      acoustic: [50, 106, 154, 198, 0.86],
      attention: [0.28, 0.78, 3, 0.09, 10, 3.5],
      mechanism: [0.18, 1.2, 0.8],
      heraldry: ['kite', 'Hooded flame', '#683e27', '#ffda82', 1],
    },
    listener: {
      name: 'Brass Listener',
      station: 'Speaking tubes and the hollow steps',
      patrol: 'Stop beside each pipe joint and listen through the brass cup.',
      investigate: 'Compare two echoes before committing to a passage.',
      pursuit: 'Track consecutive footfalls across blind corners.',
      recovery: 'Check the nearest resonant grate for a final vibration.',
      weakness: 'A clear chime takes priority over an uncertain footstep.',
      movement: [29, 58, 82, 165, 2.8],
      optics: [132, 92, 24, 1.12, 0.51, 0.14, 0.43],
      acoustic: [124, 218, 284, 340, 1.55],
      attention: [0.2, 0.86, 3.8, 0.08, 13, 5],
      mechanism: [0.16, 1.1, 0.7],
      heraldry: ['round', 'Coiled horn', '#403858', '#e6bc78', 2],
    },
    engineer: {
      name: 'Gate Engineer',
      station: 'Counterweights and the main crank housings',
      patrol: 'Visit the least secure gate first and inspect its locking pin.',
      investigate: 'Check the crank for fresh movement before searching outward.',
      pursuit: 'Guard the shortest path back to the interrupted mechanism.',
      recovery: 'Reseat the pawl and verify the gate against the gauge.',
      weakness: 'Both hands stay on the wheel during a reset.',
      movement: [33, 51, 69, 94, 1.8],
      optics: [155, 78, 22, 1.24, 0.63, 0.2, 0.58],
      acoustic: [55, 114, 160, 270, 0.74],
      attention: [0.34, 0.9, 1.8, 0.14, 7, 2.5],
      mechanism: [0.56, 0.35, 0.28],
      heraldry: ['square', 'Split cog', '#344339', '#e1cb97', 4],
    },
    runner: {
      name: 'Bell Runner',
      station: 'Long straight walks between alarm posts',
      patrol: 'Alternate between paired bells without retracing a crossing.',
      investigate: 'Run to the next junction and look back toward the noise.',
      pursuit: 'Race for the alarm if the quarry reaches a second junction.',
      recovery: 'Walk the return leg slowly to recover breath.',
      weakness: 'Fast on the straight but slow to reverse direction.',
      movement: [58, 83, 128, 82, 0.65],
      optics: [172, 72, 20, 1.34, 0.71, 0.23, 0.49],
      acoustic: [62, 142, 180, 224, 1.12],
      attention: [0.26, 0.74, 1.6, 0.17, 6, 2],
      mechanism: [0.21, 0.68, 0.5],
      heraldry: ['pennant', 'Winged bell', '#732d31', '#ffe3b3', 2],
    },
    sentinel: {
      name: 'Weir Sentinel',
      station: 'Narrow gates and the central causeway',
      patrol: 'Hold the threshold and alternate between the two approaches.',
      investigate: 'Turn toward the sound while keeping one foot on the sill.',
      pursuit: 'Leave the post only after confirming a crossing.',
      recovery: 'Take the direct route home and face the exposed approach.',
      weakness: 'The heavy visor turns slowly through a wide arc.',
      movement: [22, 38, 63, 66, 3.2],
      optics: [214, 114, 35, 1.56, 0.82, 0.29, 0.66],
      acoustic: [48, 108, 144, 196, 0.68],
      attention: [0.38, 0.92, 4.8, 0.064, 15, 4],
      mechanism: [0.32, 0.9, 0.95],
      heraldry: ['tower', 'Barred floodgate', '#283446', '#b7cadc', 5],
    },
    captain: {
      name: 'Captain of Soundings',
      station: 'Observation landings above the lower guard routes',
      patrol: 'Cross each subordinate beat once before repeating a landing.',
      investigate: 'Cover the exit while the closest patrol checks the source.',
      pursuit: 'Call the direction of travel and intercept at the next landing.',
      recovery: 'Inspect the escape route and recall the search party.',
      weakness: 'Stops to relay a confirmed sighting before giving chase.',
      movement: [44, 68, 98, 148, 1.6],
      optics: [226, 98, 32, 1.62, 0.9, 0.34, 0.72],
      acoustic: [86, 168, 216, 278, 0.92],
      attention: [0.23, 0.76, 5.4, 0.058, 18, 6],
      mechanism: [0.37, 0.48, 0.44],
      heraldry: ['shield', 'Crowned plummet', '#492744', '#f5cf72', 3],
    },
    ferryman: {
      name: 'Chain Ferryman',
      station: 'Pontoon landings and the submerged chain',
      patrol: 'Trace the waterline and pause opposite each drainage arch.',
      investigate: 'Check the downstream bank for ripples before moving inland.',
      pursuit: 'Parallel the swimmer until a safe crossing comes into reach.',
      recovery: 'Follow the chain upstream to the last occupied landing.',
      weakness: 'Surface reflections draw attention away from the upper walk.',
      movement: [38, 65, 84, 124, 1.9],
      optics: [194, 104, 27, 1.31, 0.76, 0.26, 0.62],
      acoustic: [59, 136, 298, 210, 0.88],
      attention: [0.27, 0.81, 3.2, 0.095, 11, 4],
      mechanism: [0.29, 0.65, 0.54],
      heraldry: ['oval', 'Crossed poles', '#175257', '#aae7d5', 2],
    },
    'scent-hound': {
      name: 'Scent Hound',
      station: 'Dry stone paths beside the filter beds',
      patrol: 'Circle the handler and sample the air at each fork.',
      investigate: 'Follow fresh traces down to the last dry footprint.',
      pursuit: 'Accelerate on a connected trail and cut across shallow bends.',
      recovery: 'Double back to the last strong trace and cast across the wind.',
      weakness: 'Running water washes away the trail between banks.',
      movement: [49, 78, 122, 216, 0.55],
      optics: [118, 118, 31, 1.42, 0.48, 0.12, 0.74],
      acoustic: [102, 192, 238, 256, 1.24],
      attention: [0.19, 0.72, 3.6, 0.085, 14, 5],
      mechanism: [0, 0, 0],
      heraldry: ['collar', 'Three claws', '#553728', '#e0ab77', 3],
    },
    'glass-owl': {
      name: 'Glass Owl',
      station: 'Fixed pivots above mirrored inspection lanes',
      patrol: 'Sweep between the brass stops and blink to clear the lenses.',
      investigate: 'Focus on a chime until its echo fades.',
      pursuit: 'Track the visible target within the mechanical stops.',
      recovery: 'Ease back into the moving sweep after losing focus.',
      weakness: 'Mist scatters the beam and closed shutters interrupt exposure.',
      movement: [0, 0, 0, 158, 0],
      optics: [286, 46, 16, 1.94, 1.06, 0.48, 0.84],
      acoustic: [0, 0, 0, 312, 1.48],
      attention: [0.22, 0.88, 1.2, 0.24, 4, 1.5],
      mechanism: [0, 0, 0],
      heraldry: ['diamond', 'Faceted eye', '#27395c', '#95f1fa', 1],
    },
  };

  const key = String(kind ?? '').trim().replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase().replace(/[ _]+/g, '-');
  const resolved = key === 'hound' ? 'scent-hound' : key === 'owl' ? 'glass-owl' : key;
  const id = Object.hasOwn(roster, resolved) ? resolved : 'watchman';
  const { movement, optics, acoustic, attention, mechanism, heraldry, ...behavior } = roster[id];
  const [walk, investigate, chase, turnDegrees, pause] = movement;
  const [range, degrees, near, closeGain, middleGain, farGain, darkness] = optics;
  const [step, sprint, splash, chime, curiosity] = acoustic;
  const [suspicious, alarm, hold, decay, memory, search] = attention;
  const [reset, engage, release] = mechanism;
  const [shape, emblem, field, ink, notches] = heraldry;
  const curve = [
    { distance: 0, gain: closeGain },
    { distance: near, gain: closeGain },
    { distance: range * 0.55, gain: middleGain },
    { distance: range * 0.9, gain: farGain },
    { distance: range, gain: 0 },
  ];
  const clamp = value => Math.min(1, Math.max(0, value));
  const fov = degrees * Math.PI / 180;

  return {
    kind: id,
    ...behavior,
    speed: { walk, investigate, chase },
    turnRate: turnDegrees * Math.PI / 180,
    pauseSeconds: pause,
    stationary: chase === 0,
    vision: {
      range, fov, near, darkness, curve,
      gain(distance, angle = 0, light = 1) {
        if (!(distance >= 0 && distance < range)) return 0;
        const edge = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) * 2 / fov;
        if (!(edge < 1)) return 0;
        const index = curve.findIndex(point => point.distance > distance);
        const a = curve[index - 1];
        const b = curve[index];
        const fraction = (distance - a.distance) / (b.distance - a.distance);
        const intensity = a.gain + fraction * (b.gain - a.gain);
        return intensity * (1 - edge ** 4) * (darkness + (1 - darkness) * clamp(light));
      },
    },
    hearing: { step, sprint, splash, chime, curiosity },
    crankResetSpeed: reset,
    crank: { enabled: reset > 0, engage, release, seconds: reset ? 1 / reset : null },
    alertDecay: decay,
    alert: { suspicious, alarm, hold, decay, memory, search },
    crest: { shape, emblem, field, ink, notches, label: behavior.name + ' — ' + emblem },
  };
}
