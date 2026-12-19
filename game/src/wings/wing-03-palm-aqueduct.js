export function getPalmAqueductCourts() {
  // One character per tile. The outer coping is solid. Water is shallow
  // enough to cross, but footsteps on the spillway carry down the channel.
  const tiles = {
    '#': ['limestone', false, true, 0, 0],
    '.': ['travertine', true, false, 1, 1],
    '~': ['spillway', true, false, 1.65, 1.12],
    '=': ['teak', true, false, 1.24, 0.94],
    p: ['palm', true, false, 0.54, 0.38],
    ':': ['coir', true, false, 0.35, 0.85],
    L: ['louver', true, false, 0.9, 0.55],
  };

  function court(number, name, hint, period, rows, watches) {
    const width = rows[0].length;
    const height = rows.length;
    const walls = [], palms = [], water = [], bridges = [], louvers = [];
    const surfaces = { '#': walls, p: palms, '~': water, '=': bridges, L: louvers };
    const markers = {};
    const grid = rows.map((row, y) => {
      if (row.length !== width) throw new Error('Uneven aqueduct row ' + number);
      return Array.from(row, (symbol, x) => {
        const point = { x, y };
        if (!tiles[symbol]) markers[symbol] = point;
        const [material, walkable, opaque, noise, exposure] = tiles[symbol] || tiles['.'];
        if (symbol === 'L') {
          const index = louvers.length;
          Object.assign(point, {
            axis: rows[y - 1][x] === '#' ? 'vertical' : 'horizontal',
            period, phase: index * period / 2, openFraction: 0.46,
          });
        }
        surfaces[symbol]?.push(point);
        return { ...point, material, walkable, opaque, noise, exposure };
      });
    });

    // Patrols reverse at their endpoints. Each leg is axis aligned.
    const guards = watches.map(([x, y, endX, endY, speed, pause, phase], id) => ({
      id: 'aqueduct-' + number + '-' + id,
      x, y, speed, pause, phase,
      path: [{ x, y }, { x: endX, y: endY }],
      behavior: 'ping-pong',
      facing: Math.atan2(endY - y, endX - x),
      range: 5.4 + id * 0.35,
      coneDegrees: 62 - id * 4,
    }));

    return {
      id: number, number, name, hint, wing: 3, wingName: 'Palm Aqueduct',
      width, height, rows, grid, walls, palms, water, bridges, louvers, guards,
      start: markers.S, exit: markers.E, objective: markers.K,
      optional: markers.B,
      contracts: [
        { type: 'extract', target: markers.K, exit: markers.E },
        { type: 'collect', target: markers.B, exit: markers.E },
        { type: 'unseen', maxAlerts: 0, exit: markers.E },
      ],
    };
  }

  return [
    court(25, 'The First Weir',
      'Wait in the split palm until the keeper turns toward the brass rail.',
      8.4, [
        '#################',
        '#S..p..~....p..E#',
        '#.##...~..###...#',
        '#...:..=..L...:.#',
        '#.p..#.~.#...##.#',
        '#....#.~.#.p....#',
        '#.B....=.....K..#',
        '#..###.~..###...#',
        '#...p..~.....:..#',
        '#################',
      ], [
        [2, 3, 14, 3, 1.12, 1.3, 0],
        [13, 6, 5, 6, 1.05, 1.6, 0.45],
      ]),
    court(26, 'Copper Scuppers',
      'The center bridge creaks. Take the wet edge while the two keepers separate.',
      7.8, [
        '#################',
        '#...p...#..K...p#',
        '#.###...#...##..#',
        '#...L...:...p...#',
        '#~~=~~~~=~~~~=~~#',
        '#...p..:....L...#',
        '#.##..###..#..#.#',
        '#S...:..B..#..E.#',
        '#...p......#....#',
        '#################',
      ], [
        [1, 3, 12, 3, 1.24, 1.1, 0.2],
        [15, 5, 4, 5, 1.18, 1.4, 0.6],
      ]),
    court(27, 'Date Harvest',
      'Cross behind the long patrol and pocket the tally beneath the western arch.',
      7.6, [
        '#################',
        '#E..#...~..p...S#',
        '#...#.p.~....##.#',
        '#.p.L...=..:....#',
        '###.#...~..###..#',
        '#B..#.p.~...p...#',
        '#...:...=...L...#',
        '#.###...~..#..#.#',
        '#...K...~..#....#',
        '#################',
      ], [
        [6, 1, 6, 8, 1.28, 1.8, 0.1],
        [15, 6, 2, 6, 1.32, 1.1, 0.42],
      ]),
    court(28, 'Twin Sluices',
      'Follow the coir strips between gates. The lower gate opens half a cycle later.',
      7.2, [
        '#################',
        '#S..p~....p~...B#',
        '#.##.~.##..~.##.#',
        '#..:.=..L..=.:..#',
        '#....~..#..~....#',
        '#.##.~..#..~.##.#',
        '#..p.=..L..=.p..#',
        '#.##.~.##..~..#.#',
        '#K...~....:~...E#',
        '#################',
      ], [
        [1, 3, 15, 3, 1.35, 1.2, 0],
        [1, 6, 15, 6, 1.35, 1.2, 0.5],
      ]),
    court(29, 'Salt Bloom',
      'Slip around the white masonry while the north lookout faces the pool.',
      7, [
        '#################',
        '#..B...p....#..E#',
        '#.####...##.#...#',
        '#....L.:..#...p.#',
        '#.p..#~~~~=~~~..#',
        '#....#~.K.#..~..#',
        '#.##.#~...#..~..#',
        '#S...:=...L..=..#',
        '#..p..~...#..~.p#',
        '#################',
      ], [
        [1, 1, 11, 1, 1.36, 1.2, 0.12],
        [14, 8, 14, 1, 1.16, 1.6, 0.38],
        [3, 7, 12, 7, 1.22, 1.4, 0.7],
      ]),
    court(30, 'Palm Press',
      'Use the eastern palms to break sight before doubling back to the press.',
      6.8, [
        '#################',
        '#E...:..~..p...K#',
        '#..###..~..###..#',
        '#.p..#..=..#..p.#',
        '#....L..~..L....#',
        '#~~=~~~~=~~~~=~~#',
        '#....:..~..:....#',
        '#..###..~..###..#',
        '#B..p...~...p..S#',
        '#################',
      ], [
        [1, 4, 15, 4, 1.42, 1, 0.3],
        [1, 6, 15, 6, 1.28, 1.3, 0.85],
        [14, 1, 14, 8, 1.18, 1.5, 0.52],
      ]),
    court(31, 'The Dry Lock',
      'The quiet floor inside the lock gives you time to watch the far crossing.',
      6.6, [
        '#################',
        '#S...~..p..~...E#',
        '#.p..~.###.~..p.#',
        '#....=..B..=....#',
        '####.~.###.~.####',
        '#....~.:::.~....#',
        '#.p..L.:::.L..p.#',
        '#.##.~.###.~.##.#',
        '#....~..K..~....#',
        '#################',
      ], [
        [4, 1, 4, 8, 1.45, 1.3, 0],
        [12, 8, 12, 1, 1.45, 1.3, 0.22],
        [2, 3, 14, 3, 1.3, 1, 0.54],
      ]),
    court(32, 'Rain Gauge',
      'Pause beside the gauge until both crosswalks clear. The low palm hides the return.',
      6.4, [
        '#################',
        '#K...p...#...p.S#',
        '#.#.###..#.###..#',
        '#.#...:..L......#',
        '#~~=~~~~=~~~~=~~#',
        '#...p..#....p...#',
        '#.###..#..###.#.#',
        '#...:..L...:..#.#',
        '#E.....#...B....#',
        '#################',
      ], [
        [3, 3, 15, 3, 1.52, 1, 0.24],
        [13, 7, 1, 7, 1.4, 1.1, 0.64],
        [8, 1, 8, 8, 1.22, 1.3, 0.8],
      ]),
    court(33, 'Hanging Roots',
      'Move from root to root along the flooded aisle when the lamps swing away.',
      6.2, [
        '#################',
        '#S.p..#...#..p.B#',
        '#..##.#.p.#.##..#',
        '#...:.L...L.:...#',
        '#.###.#.~.#.###.#',
        '#p..p..~=~..p..p#',
        '#.###.#.~.#.###.#',
        '#...:.=...=.:...#',
        '#E....#...#....K#',
        '#################',
      ], [
        [1, 3, 15, 3, 1.46, 0.9, 0],
        [15, 7, 1, 7, 1.52, 1, 0.35],
        [8, 8, 8, 1, 1.28, 1.2, 0.66],
      ]),
    court(34, 'Filter House',
      'The filter beds block the side lamps. Save the middle opening for the trip out.',
      6, [
        '#################',
        '#B..~....K..~..E#',
        '#.#.~.#####.~.#.#',
        '#.p.=...:...=.p.#',
        '#.#.~.##L##.~.#.#',
        '#...~...p...~...#',
        '#.#.~.##L##.~.#.#',
        '#.:.=.......=.:.#',
        '#S..~..p....~...#',
        '#################',
      ], [
        [1, 3, 15, 3, 1.55, 0.9, 0.16],
        [3, 8, 3, 1, 1.36, 1.1, 0.46],
        [13, 1, 13, 8, 1.4, 1, 0.74],
      ]),
    court(35, 'Counterweight',
      'Watch the two narrow banks from the shade before committing to the upper span.',
      5.8, [
        '#################',
        '#E...#..p..#...S#',
        '#..p.L..=..L.p..#',
        '####.#..~..#.####',
        '#K...#..~..#...B#',
        '#.:..=~~=~~=..:.#',
        '#.##.#..~..#.##.#',
        '#..p.#..=..#.p..#',
        '#....:.....:....#',
        '#################',
      ], [
        [1, 2, 15, 2, 1.62, 0.9, 0.2],
        [4, 1, 4, 8, 1.4, 1, 0.42],
        [12, 8, 12, 1, 1.4, 1, 0.7],
        [2, 8, 14, 8, 1.26, 1.2, 0.86],
      ]),
    court(36, 'The Crown Flume',
      'Take the seal from the upper island. Return through the staggered gates below.',
      5.6, [
        '#################',
        '#S..p~..K..~p..E#',
        '#.##.~.###.~.##.#',
        '#..:.=.....=.:..#',
        '#.##.~.#p#.~.##.#',
        '#~~=~~~~=~~~~=~~#',
        '#.##.~.#.#.~.##.#',
        '#..p.L..:..L.p..#',
        '#....~..B..~....#',
        '#################',
      ], [
        [1, 3, 15, 3, 1.62, 0.8, 0],
        [15, 7, 1, 7, 1.56, 0.9, 0.35],
        [4, 8, 4, 1, 1.44, 1, 0.52],
        [12, 1, 12, 8, 1.48, 1, 0.82],
      ]),
  ];
}
