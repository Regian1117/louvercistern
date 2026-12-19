export function getMyrtleRotundaCourts() {
  // Routes are closed rectangles. A watch pauses at each corner before
  // taking the next straight leg. Negative direction reverses circulation.
  const materials = {
    '#': ['marble', false, true, 0, 0],
    '.': ['mosaic', true, false, 1, 1],
    m: ['myrtle', true, false, 0.62, 0.32],
    ':': ['velvet', true, false, 0.28, 0.78],
    '+': ['skylight', true, false, 1.08, 1.55],
    L: ['louver', true, false, 0.88, 0.58],
    '~': ['fountain', true, false, 1.72, 1.16],
  };

  function court(number, name, hint, period, rows, circuits) {
    const width = rows[0].length;
    const height = rows.length;
    const walls = [], hedges = [], water = [], lights = [], louvers = [];
    const groups = { '#': walls, m: hedges, '~': water, '+': lights, L: louvers };
    const markers = {};
    const grid = rows.map((row, y) => {
      if (row.length !== width) throw new Error('Uneven rotunda row ' + number);
      return Array.from(row, (symbol, x) => {
        const point = { x, y };
        if (!materials[symbol]) markers[symbol] = point;
        if (symbol === 'L') {
          Object.assign(point, {
            axis: rows[y - 1][x] === '#' ? 'vertical' : 'horizontal',
            period, phase: period * (louvers.length % 2) / 2,
            openFraction: 0.42,
          });
        }
        groups[symbol]?.push(point);
        const [material, walkable, opaque, noise, exposure] =
          materials[symbol] || materials['.'];
        return { ...point, material, walkable, opaque, noise, exposure };
      });
    });

    const guards = circuits.map(([x, y, right, bottom, velocity, pause, phase], id) => {
      const path = [
        { x, y }, { x: right, y },
        { x: right, y: bottom }, { x, y: bottom },
      ];
      if (velocity < 0) path.splice(1, 3, ...path.slice(1).reverse());
      return {
        id: 'rotunda-' + number + '-' + id,
        x, y, path, speed: Math.abs(velocity), pause, phase,
        behavior: 'loop', facing: velocity < 0 ? Math.PI / 2 : 0,
        range: 5.6 + id * 0.25, coneDegrees: 64 - id * 3,
      };
    });
    return {
      id: number, number, name, hint, wing: 4, wingName: 'Myrtle Rotunda',
      width, height, rows, grid, walls, hedges, water, lights, louvers, guards,
      start: markers.S, exit: markers.E, objective: markers.K, optional: markers.B,
      contracts: [
        { type: 'extract', target: markers.K, exit: markers.E },
        { type: 'collect', target: markers.B, exit: markers.E },
        { type: 'unseen', maxAlerts: 0, exit: markers.E },
      ],
    };
  }

  return [
    court(37, 'Laurel Vestibule',
      'Follow the outer keeper clockwise. Let the inner keeper pass before entering the hedge.',
      7.2, [
        '#################',
        '#S..m...+...m..E#',
        '#..##.......##..#',
        '#....:..L..:....#',
        '#..m..##.##..m..#',
        '#..+..#.K.#..+..#',
        '#..m..##.##..m..#',
        '#....:..L..:....#',
        '#..##.......##..#',
        '#...m...B...m...#',
        '#################',
      ], [
        [2, 1, 14, 9, 1.36, 0.9, 0.08],
        [5, 3, 11, 7, -1.42, 0.7, 0.54],
      ]),
    court(38, 'Porcelain Dial',
      'Count the corner pauses from the velvet strip. Cross the dial behind the shorter loop.',
      6.9, [
        '#################',
        '#B...m..#..m...K#',
        '#..:....L....:..#',
        '#..###..#..###..#',
        '#..m...+++...m..#',
        '#..+..+~~~+..+..#',
        '#..m...+++...m..#',
        '#..###..#..###..#',
        '#..:....L....:..#',
        '#S...m..#..m...E#',
        '#################',
      ], [
        [2, 2, 14, 8, -1.48, 0.8, 0.12],
        [6, 4, 10, 6, 1.24, 0.95, 0.62],
      ]),
    court(39, 'The Clipped Arch',
      'Use the western slit when the two patrols meet on the eastern side.',
      6.7, [
        '#################',
        '#E..:...m...:..S#',
        '#.m..###.###..m.#',
        '#....#..B..#....#',
        '#.##.#.###.#.##.#',
        '#..+.L..:..L.+..#',
        '#.##.#.###.#.##.#',
        '#....#..K..#....#',
        '#.m..###.###..m.#',
        '#...:...m...:...#',
        '#################',
      ], [
        [1, 3, 4, 7, 1.32, 0.7, 0.3],
        [12, 3, 15, 7, -1.36, 0.7, 0.64],
        [4, 1, 12, 9, 1.52, 0.9, 0.8],
      ]),
    court(40, 'Lemon Glass',
      'The glass throws light across both diagonals. Duck into myrtle at the four corners.',
      6.5, [
        '#################',
        '#S..+...:...+..B#',
        '#.m...#####...m.#',
        '#..+..#...#..+..#',
        '#...m...L...m...#',
        '#.##..+.K.+..##.#',
        '#...m...L...m...#',
        '#..+..#...#..+..#',
        '#.m...#####...m.#',
        '#E..+...:...+...#',
        '#################',
      ], [
        [1, 1, 15, 9, -1.52, 0.8, 0.12],
        [4, 4, 12, 6, 1.42, 0.6, 0.46],
        [5, 1, 11, 9, 1.35, 0.9, 0.75],
      ]),
    court(41, 'The Echo Bowl',
      'Circle the basin on velvet. Step into the fountain only after the inner watch turns.',
      6.3, [
        '#################',
        '#K...m..+..m...E#',
        '#..##...L...##..#',
        '#...:::...:::...#',
        '#.m.:.~~~~~.:.m.#',
        '#.+.:.~.B.~.:.+.#',
        '#.m.:.~~~~~.:.m.#',
        '#...:::...:::...#',
        '#..##...L...##..#',
        '#S...m..+..m....#',
        '#################',
      ], [
        [2, 1, 14, 9, 1.58, 0.65, 0.16],
        [4, 3, 12, 7, -1.46, 0.8, 0.58],
        [5, 2, 11, 8, 1.32, 0.7, 0.84],
      ]),
    court(42, 'Orangery Doors',
      'Choose a gate from the north recess. Both side galleries have cover near the turn.',
      6.1, [
        '#################',
        '#...m...S...m...#',
        '#.:.....+.....:.#',
        '#..###.#.#.###..#',
        '#..#B..#.#..K#..#',
        '#m.L...:.:...L.m#',
        '#..#...#.#...#..#',
        '#..###.#.#.###..#',
        '#.:.....+.....:.#',
        '#...m...E...m...#',
        '#################',
      ], [
        [1, 2, 6, 8, 1.48, 0.7, 0.1],
        [10, 2, 15, 8, -1.5, 0.7, 0.42],
        [2, 1, 14, 9, 1.62, 0.6, 0.74],
      ]),
    court(43, 'The Green Choir',
      'Approach the choir through a side passage. The central lamp sees along the full aisle.',
      5.9, [
        '#################',
        '#S..:...+...:..E#',
        '#..m..m...m..m..#',
        '#.##.##.L.##.##.#',
        '#....:..+..:....#',
        '#.m..#..K..#..m.#',
        '#....:..+..:....#',
        '#.##.##.L.##.##.#',
        '#..m..m...m..m..#',
        '#...:...B...:...#',
        '#################',
      ], [
        [1, 2, 4, 8, -1.45, 0.6, 0.14],
        [12, 2, 15, 8, 1.45, 0.6, 0.62],
        [7, 1, 9, 9, -1.58, 0.85, 0.38],
      ]),
    court(44, 'Oculus',
      'Stay beside the pillars until the fast watch clears the skylight. Cross in its wake.',
      5.7, [
        '#################',
        '#B...m..:..m...S#',
        '#..:....L....:..#',
        '#..##..+++..##..#',
        '#..m..+++++..m..#',
        '#...:.++K++.:...#',
        '#..m..+++++..m..#',
        '#..##..+++..##..#',
        '#..:....L....:..#',
        '#E...m..:..m....#',
        '#################',
      ], [
        [2, 2, 14, 8, 1.65, 0.6, 0.18],
        [5, 1, 11, 9, -1.54, 0.75, 0.44],
        [6, 4, 10, 6, 1.72, 0.55, 0.76],
      ]),
    court(45, 'Four Perfumes',
      'Each little garden has a blind corner. Use the center runner to change sides.',
      5.5, [
        '#################',
        '#S..m...+...m..B#',
        '#..:....L....:..#',
        '#..###.....###..#',
        '#..#m..#.#..m#..#',
        '#..:...:.:...:..#',
        '#..#m..#.#..m#..#',
        '#..###.....###..#',
        '#..:....L....:..#',
        '#K..m...+...m..E#',
        '#################',
      ], [
        [2, 2, 6, 5, 1.42, 0.65, 0.1],
        [10, 2, 14, 5, -1.46, 0.65, 0.34],
        [2, 5, 6, 8, -1.5, 0.55, 0.62],
        [10, 5, 14, 8, 1.54, 0.55, 0.86],
      ]),
    court(46, 'Moonwell',
      'Let the two rim patrols pass each other before crossing to the island.',
      5.4, [
        '#################',
        '#E...:..m..:...K#',
        '#.m..#.....#..m.#',
        '#....:..L..:....#',
        '#..#.~~~~~~~.#..#',
        '#..+.~..B..~.+..#',
        '#..#.~~~~~~~.#..#',
        '#....:..L..:....#',
        '#.m..#.....#..m.#',
        '#S...:..m..:....#',
        '#################',
      ], [
        [1, 1, 15, 9, 1.72, 0.6, 0.13],
        [2, 2, 4, 8, -1.5, 0.7, 0.36],
        [12, 2, 14, 8, 1.5, 0.7, 0.6],
        [4, 3, 12, 7, -1.62, 0.5, 0.8],
      ]),
    court(47, 'The Brass Meridian',
      'Wait at the velvet ends of the meridian. The long loops cross at both gates.',
      5.2, [
        '#################',
        '#..m....K....m..#',
        '#.:..:..+..:..:.#',
        '#..##.#.L.#.##..#',
        '#.....#.+.#.....#',
        '#S.m..:.+.:..m.E#',
        '#.....#.+.#.....#',
        '#..##.#.L.#.##..#',
        '#.:..:..+..:..:.#',
        '#..m....B....m..#',
        '#################',
      ], [
        [1, 2, 5, 8, 1.56, 0.55, 0.24],
        [11, 2, 15, 8, -1.56, 0.55, 0.64],
        [5, 1, 9, 9, -1.72, 0.6, 0.4],
        [7, 2, 11, 8, 1.68, 0.5, 0.88],
      ]),
    court(48, 'The Last Garland',
      'Take the center seal between turns. Hide in the southern hedge before the final ascent.',
      5, [
        '#################',
        '#S..m...+...m..E#',
        '#.:.....L.....:.#',
        '#..##..m.m..##..#',
        '#....:..+..:....#',
        '#.m..+.~K~.+..m.#',
        '#....:..+..:....#',
        '#..##..m.m..##..#',
        '#.:.....L.....:.#',
        '#...m...B...m...#',
        '#################',
      ], [
        [2, 1, 14, 9, 1.76, 0.5, 0.1],
        [5, 2, 11, 8, -1.68, 0.6, 0.32],
        [1, 4, 15, 6, 1.72, 0.5, 0.55],
        [6, 3, 10, 7, -1.52, 0.65, 0.82],
      ]),
  ];
}
