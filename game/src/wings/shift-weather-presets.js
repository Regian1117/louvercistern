export function resolveShiftAndWeatherProfile(shift, weatherIndex, hard) {
  // Public indices are zero based. Names can also be used in saved runs.
  const shifts = ['dawn', 'day', 'night'];
  const weathers = ['clear', 'mist', 'rain', 'storm'];
  function indexOf(value, names, label) {
    const key = String(value ?? 0).trim().toLowerCase();
    const index = /^\d+$/.test(key) ? Number(key) : names.indexOf(key);
    if (index < 0 || index >= names.length) {
      throw new RangeError('Unknown ' + label + ' ' + key);
    }
    return index;
  }
  const s = indexOf(shift, shifts, 'shift');
  const w = indexOf(weatherIndex, weathers, 'weather');
  const expert = hard === true || hard === 1 || hard === 'hard' || hard === 'true';
  const mode = expert ? 'hard' : 'normal';
  const profileIndex = (s * 4 + w) * 2 + Number(expert);

  // Each pair is normal then hard. Distances are court tiles, angles are
  // degrees and timings are simulation seconds. Exposure is linear light.
  const palettes = [
    [
      ['#ffe2ae', '#708784', '#354a50', '#ffbb68'],
      ['#ffe7c9', '#a4b4ac', '#53686a', '#ffc17a'],
      ['#edc7ad', '#728e97', '#344d5c', '#ffb56f'],
      ['#b6bbc8', '#516879', '#263548', '#ffac5f'],
    ],
    [
      ['#fff6ce', '#98b797', '#35574f', '#ffd05d'],
      ['#f0f4dc', '#b5c9ba', '#58746e', '#ffca65'],
      ['#d5e5eb', '#82a7b2', '#375766', '#ffbe58'],
      ['#adbcd1', '#637b93', '#29394c', '#ffac49'],
    ],
    [
      ['#a7ccff', '#385471', '#132435', '#ffdb88'],
      ['#afc6e4', '#586d83', '#25394e', '#ffe09d'],
      ['#8bb6de', '#304c6a', '#101e32', '#ffd184'],
      ['#879ecb', '#253c5e', '#0c1628', '#ffbf68'],
    ],
  ];
  // Ambient, direct, shadow floor, fog density, reflected wet light.
  const lightLevels = [
    [[.54,.64,.29,.012,.04], [.57,.68,.32,.010,.04]],
    [[.51,.39,.35,.086,.12], [.54,.43,.37,.076,.14]],
    [[.43,.44,.28,.044,.32], [.46,.48,.31,.038,.36]],
    [[.32,.28,.21,.065,.47], [.35,.31,.24,.058,.51]],
    [[.78,.94,.42,.006,.06], [.81,.98,.45,.005,.07]],
    [[.71,.57,.49,.072,.16], [.74,.62,.52,.064,.18]],
    [[.62,.63,.38,.034,.41], [.65,.68,.41,.030,.45]],
    [[.45,.42,.29,.054,.56], [.48,.47,.32,.048,.60]],
    [[.23,.38,.12,.016,.08], [.26,.42,.15,.014,.09]],
    [[.26,.22,.17,.096,.14], [.29,.26,.20,.084,.16]],
    [[.19,.29,.11,.051,.37], [.22,.33,.14,.045,.41]],
    [[.14,.18,.08,.079,.53], [.17,.22,.11,.070,.57]],
  ];
  // Range factor, angle factor, time to identify, memory, turn speed.
  const cones = [
    [[1.00,1.00,1.25,2.4, 86], [1.12,1.07,1.00,3.1,100]],
    [[ .78, .92,1.47,2.1, 80], [ .90,1.00,1.17,2.8, 94]],
    [[ .89, .96,1.36,2.3, 83], [1.01,1.04,1.08,3.0, 97]],
    [[ .73, .90,1.52,2.0, 78], [ .86, .98,1.21,2.7, 92]],
    [[1.12,1.05,1.12,2.7, 92], [1.24,1.13, .90,3.4,106]],
    [[ .87, .96,1.34,2.3, 85], [ .99,1.04,1.07,3.0, 99]],
    [[ .98,1.01,1.24,2.5, 89], [1.10,1.09, .99,3.2,103]],
    [[ .82, .94,1.41,2.2, 82], [ .95,1.02,1.12,2.9, 96]],
    [[ .86, .91,1.39,2.2, 83], [ .98, .99,1.11,2.9, 97]],
    [[ .66, .84,1.64,1.9, 76], [ .78, .92,1.31,2.6, 90]],
    [[ .76, .88,1.52,2.0, 79], [ .88, .96,1.21,2.7, 93]],
    [[ .61, .82,1.72,1.8, 73], [ .74, .90,1.37,2.5, 87]],
  ];
  // Cycle factor, open fraction factor, transition, warning lead, wind drift.
  const shutters = [
    [[1.00,1.00,.38,.80,.01], [.90,.88,.32,.64,.02]],
    [[1.09,1.04,.44,.88,.03], [.98,.92,.38,.72,.04]],
    [[ .96, .98,.35,.76,.06], [.86,.86,.29,.60,.08]],
    [[ .88, .94,.31,.70,.12], [.79,.82,.25,.54,.15]],
    [[ .94, .96,.34,.76,.01], [.85,.84,.28,.60,.02]],
    [[1.03,1.00,.40,.84,.03], [.93,.88,.34,.68,.04]],
    [[ .90, .94,.31,.72,.07], [.81,.82,.25,.56,.09]],
    [[ .82, .90,.27,.66,.13], [.74,.78,.21,.50,.16]],
    [[1.12,1.08,.46,.92,.02], [1.01,.96,.40,.76,.03]],
    [[1.21,1.12,.52,1.0,.04], [1.09,1.0,.46,.84,.05]],
    [[1.08,1.06,.43,.88,.08], [.97,.94,.37,.72,.10]],
    [[1.00,1.02,.39,.82,.14], [.90,.90,.33,.66,.17]],
  ];
  // Hearing factor, footfall gain, mask, echo decay, distraction lifetime.
  const sound = [
    [[1.00,1.00,.04,.74,3.6], [1.15,1.08,.03,.82,3.1]],
    [[ .94, .94,.10,.81,3.8], [1.08,1.02,.08,.89,3.3]],
    [[ .76,1.12,.36,.62,3.2], [ .89,1.20,.30,.70,2.7]],
    [[ .63,1.18,.54,.55,2.9], [ .76,1.26,.46,.63,2.4]],
    [[ .95, .98,.08,.68,3.4], [1.09,1.06,.06,.76,2.9]],
    [[ .89, .92,.14,.75,3.6], [1.03,1.00,.11,.83,3.1]],
    [[ .71,1.10,.40,.56,3.0], [ .84,1.18,.34,.64,2.5]],
    [[ .58,1.16,.58,.49,2.7], [ .71,1.24,.50,.57,2.2]],
    [[1.12,1.04,.02,.86,3.9], [1.27,1.12,.01,.94,3.4]],
    [[1.06, .98,.07,.93,4.1], [1.20,1.06,.05,1.01,3.6]],
    [[ .88,1.16,.32,.74,3.5], [1.01,1.24,.26,.82,3.0]],
    [[ .75,1.22,.50,.67,3.2], [ .88,1.30,.42,.75,2.7]],
  ];
  // Rain, wind, drip density, lightning interval, lit duration, thunder lag.
  const fronts = [
    [[0,.15,.12,0,0,0], [0,.18,.14,0,0,0]],
    [[0,.21,.32,0,0,0], [0,.24,.35,0,0,0]],
    [[.62,.42,.66,0,0,0], [.67,.48,.72,0,0,0]],
    [[.91,.82,.93,12,.44,1.8], [.96,.90,.98,9,.57,1.5]],
    [[0,.24,.08,0,0,0], [0,.27,.10,0,0,0]],
    [[0,.28,.26,0,0,0], [0,.31,.29,0,0,0]],
    [[.56,.49,.61,0,0,0], [.61,.55,.67,0,0,0]],
    [[.86,.88,.88,11,.40,1.6], [.91,.96,.93,8,.53,1.3]],
    [[0,.10,.16,0,0,0], [0,.13,.18,0,0,0]],
    [[0,.16,.38,0,0,0], [0,.19,.41,0,0,0]],
    [[.68,.38,.73,0,0,0], [.73,.44,.79,0,0,0]],
    [[.95,.78,.95,13,.50,2.1], [1,.86,1,10,.63,1.8]],
  ];
  // Score, patrol speed, suspicion recovery rate and par time.
  const rewards = [
    [[1,1,1,1], [1.50,1.14,.82,.90]],
    [[1.04,.96,1.08,1.04], [1.56,1.10,.90,.94]],
    [[1.08,.98,1.05,1.06], [1.62,1.12,.87,.96]],
    [[1.16,.94,1.12,1.12], [1.74,1.08,.94,1.02]],
    [[1.12,1.06,.94,.96], [1.68,1.20,.76,.86]],
    [[1.16,1.02,1.02,1], [1.74,1.16,.84,.90]],
    [[1.20,1.04,.99,1.02], [1.80,1.18,.81,.92]],
    [[1.28,1,1.06,1.08], [1.92,1.14,.88,.98]],
    [[1.06,.98,1.04,1.04], [1.59,1.12,.86,.94]],
    [[1.10,.94,1.12,1.08], [1.65,1.08,.94,.98]],
    [[1.14,.96,1.09,1.10], [1.71,1.10,.91,1]],
    [[1.22,.92,1.16,1.16], [1.83,1.06,.98,1.06]],
  ];

  const select = table => table[s * 4 + w][Number(expert)];
  const [sun, sky, shade, lamp] = palettes[s][w];
  const [ambient, direct, shadowFloor, fogDensity, reflection] = select(lightLevels);
  const [range, angle, detectionSeconds, memorySeconds, turnSpeed] = select(cones);
  const [cycle, opening, transition, warning, drift] = select(shutters);
  const [hearing, footsteps, masking, decay, distraction] = select(sound);
  const [rain, wind, drip, interval, duration, thunderDelay] = select(fronts);
  const [score, patrol, recovery, parTime] = select(rewards);
  const firstRun = profileIndex * 18 + 1;
  const firstContract = (firstRun - 1) * 3 + 1;

  return {
    id: [shifts[s], weathers[w], mode].join('-'),
    profileIndex, shift: shifts[s], shiftIndex: s,
    weather: weathers[w], weatherIndex: w, hard: expert, mode,
    lighting: {
      sun, sky, shade, lamp, ambient, direct, shadowFloor, fogDensity, reflection,
      azimuth: [72, 168, 294][s],
      elevation: [16, 63, 31][s],
      lampStrength: [.52, .24, .92][s],
    },
    cone: { range, angle, detectionSeconds, memorySeconds, turnSpeed },
    louver: { cycle, opening, transition, warning, drift },
    acoustic: { hearing, footsteps, masking, decay, distraction },
    storm: {
      rain, wind, drip, interval, duration, thunderDelay,
      enabled: interval > 0,
      flashExposure: interval ? [1.35, 1.2, 1.65][s] : 1,
      thunderMask: interval ? (expert ? .72 : .84) : 0,
    },
    multipliers: { score, patrol, recovery, parTime, range, angle, hearing, footsteps },
    runs: Array.from({ length: 18 }, (_, offset) => ({
      id: firstRun + offset,
      profileIndex,
      contracts: ['extract', 'collect', 'unseen'].map((type, slot) => ({
        id: firstContract + offset * 3 + slot,
        type, scoreMultiplier: score,
      })),
    })),
  };
}

export function listAllShiftWeatherProfiles() {
  return Array.from({ length: 24 }, (_, index) =>
    resolveShiftAndWeatherProfile(Math.floor(index / 8), (index >> 1) % 4, !!(index & 1))
  );
}
