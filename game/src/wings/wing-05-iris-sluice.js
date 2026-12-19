export function getIrisSluiceCourts() {
  // Each character is one tile. Patrols use zero-based tile addresses.
  // World coordinates refer to tile centers except for rectangle origins.
  const tile = 48;
  const courts = [];

  function court(id, name, hint, par, rows, watches) {
    const width = rows[0].length;
    const height = rows.length;
    const point = (x, y) => ({ x: (x + .5) * tile, y: (y + .5) * tile });
    const walls = [], surfaces = [], shadows = [], seals = [];
    const level = {
      id, number: id, name, wing: 5, wingName: 'Iris Sluice',
      hint, par, parSeconds: par, tileSize: tile, map: rows,
      width: width * tile, height: height * tile,
      walls, surfaces, shadows, seals,
      palette: { stone: '#344954', water: '#207978', light: '#ffcf88' },
      ambience: 'cistern',
    };

    rows.forEach((row, y) => {
      if (row.length !== width) throw new Error('Uneven iris course ' + id);
      for (let x = 0; x < width; x++) {
        const symbol = row[x];
        const p = point(x, y);
        if (symbol === 'S') level.spawn = level.start = p;
        if (symbol === 'E') level.exit = p;
        if (symbol === 'R') level.relic = p;
        if (symbol === 'K') seals.push({ ...p, id: id + '-' + seals.length });
        if (!'#~g_'.includes(symbol)) continue;

        // Merge contiguous runs to avoid interior edges in sight and sound rays.
        let end = x + 1;
        while (row[end] === symbol) end++;
        const rect = { x: x * tile, y: y * tile, w: (end - x) * tile, h: tile };
        if (symbol === '#') walls.push({ ...rect, material: 'stone' });
        if (symbol === '_') shadows.push({ ...rect, visibility: .32 });
        if (symbol === '~') surfaces.push({ ...rect, type: 'water', noise: 1.2 });
        if (symbol === 'g') surfaces.push({ ...rect, type: 'gravel', noise: 1.65 });
        x = end - 1;
      }
    });
    level.seal = seals[0];
    level.guards = watches.map(([speed, pause, ...coords], index) => {
      const path = [];
      for (let i = 0; i < coords.length; i += 2) {
        path.push(point(coords[i], coords[i + 1]));
      }
      const [a, b] = path;
      return {
        ...a, id: id + ':watch:' + index, path, patrol: path, speed,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
        range: tile * 5.25, fov: Math.PI * .42,
        pause, mode: 'pingpong', hearing: tile * 3.6,
      };
    });
    courts.push(level);
  }

  court(49, 'First Aperture',
    'Wait in the dry recess until the upper keeper turns toward the spillway.', 38, [
      '###################',
      '#S.._...#....g...E#',
      '#.####..#.#####...#',
      '#.......~.........#',
      '#.._#...~..#..##..#',
      '#...#...~..#..._..#',
      '#.###.#####..###..#',
      '#...g.........g...#',
      '#.R...#..K..#.....#',
      '###################',
    ], [
      [58, .8, 2,3, 15,3],
      [62, .6, 16,7, 4,7],
    ]);

  court(50, 'Silt Gauge',
    'Slip behind the gauge on the long southbound pass. Gravel carries across the pool.', 42, [
      '###################',
      '#..K..#...._..#..R#',
      '#.###.#.#####.#...#',
      '#.._..#...~...#...#',
      '#.........~.......#',
      '###.###...~.###.###',
      '#...#.._..~...#...#',
      '#...#.######..#.g.#',
      '#S..g.........g..E#',
      '###################',
    ], [
      [63, .5, 1,4, 16,4, 16,1],
      [54, .9, 3,8, 3,4, 3,3],
    ]);

  court(51, 'Paired Leaves',
    'The leaves hide both side passages. Take the seal before committing to the far bank.', 44, [
      '###################',
      '#S.....g.....g...K#',
      '#.###..###.###.##.#',
      '#...#....~....#...#',
      '#._.#..#.~.#..#._.#',
      '#...#..#.~.#..#...#',
      '#......#...#......#',
      '###.##.#####.##.###',
      '#R..g...._....g..E#',
      '###################',
    ], [
      [67, .75, 4,1, 15,1],
      [64, .5, 6,6, 1,6, 1,3],
      [57, 1, 17,3, 17,6, 12,6],
    ]);

  court(52, 'Rain Chain',
    'Cross the chain of pools just after the middle patrol clears the shadow.', 46, [
      '###################',
      '#R..#....K....#..E#',
      '#...#.#######.#...#',
      '#...~...._....~...#',
      '###.~.##...##.~.###',
      '#...~....g....~...#',
      '#.#####..#..#####.#',
      '#......_..._......#',
      '#S..##..~~~..##...#',
      '###################',
    ], [
      [71, .4, 1,3, 17,3],
      [61, .7, 16,5, 2,5],
      [55, .8, 8,7, 8,3],
    ]);

  court(53, 'Counterweight',
    'The western keeper doubles back at the weight. Follow the return trip to the seal.', 48, [
      '###################',
      '#.._....#....g...R#',
      '#.#####.#.###.###.#',
      '#K....#...#...#...#',
      '#.###.###.#.#.#._.#',
      '#...#...~...#.....#',
      '###.#.#.~.#####.#.#',
      '#.....#.~.......#.#',
      '#S.g..#...##..g..E#',
      '###################',
    ], [
      [61, .85, 1,1, 1,5, 3,5],
      [70, .6, 7,7, 15,7, 15,5],
      [58, .9, 17,1, 17,6],
    ]);

  court(54, 'Whitewater Steps',
    'Use the dry islands between channels to break the crossing into three short runs.', 50, [
      '###################',
      '#S..~....#..._...E#',
      '#.#.~.##.#.#####..#',
      '#...~.._...~......#',
      '#.#####.##.~.####.#',
      '#.._....~..~....K.#',
      '###.###.~.#####.#.#',
      '#...g...~..._...#.#',
      '#R..#.....#...g...#',
      '###################',
    ], [
      [68, .5, 5,3, 16,3],
      [72, .45, 15,5, 2,5],
      [60, .9, 3,7, 13,7],
    ]);

  court(55, 'Split Diaphragm',
    'Both entrances to the center are watched. Approach from the side opposite the relic.', 52, [
      '###################',
      '#R.....g...g.....E#',
      '#.#####..#..#####.#',
      '#..._....#...._...#',
      '#.#.###..K..###.#.#',
      '#.#...#..~..#...#.#',
      '#.###.#######.###.#',
      '#.......~~~.......#',
      '#S..g.#.._..#.g...#',
      '###################',
    ], [
      [73, .4, 1,1, 12,1],
      [68, .6, 8,3, 1,3, 1,7],
      [65, .55, 10,3, 17,3, 17,7],
      [56, 1, 13,7, 5,7],
    ]);

  court(56, 'Bell Mouth',
    'The narrow throat amplifies footsteps. Let the keeper pass before entering the water.', 54, [
      '###################',
      '#..K..#.....#....R#',
      '#.###.#.###.#.###.#',
      '#...#..._~_...#...#',
      '###.#####~#####.###',
      '#........~........#',
      '#.##.###...###.##.#',
      '#....g...#...g....#',
      '#S.#..._.#._...#.E#',
      '###################',
    ], [
      [70, .5, 5,3, 13,3],
      [76, .65, 16,5, 2,5],
      [62, .7, 1,7, 7,7],
      [65, .8, 17,7, 11,7],
    ]);

  court(57, 'Drowned Dial',
    'Circle the dial in the wake of the outer watch. The inner pool has two exits.', 57, [
      '###################',
      '#S......g....._..R#',
      '#.#####.###.#####.#',
      '#.#.....~~~.....#.#',
      '#.#.###.~K~.###.#.#',
      '#..._...~~~..._...#',
      '#.#####.###.#####.#',
      '#........g........#',
      '#.._..#.....#.._.E#',
      '###################',
    ], [
      [72, .6, 4,1, 17,1, 17,5],
      [69, .5, 14,7, 1,7, 1,3],
      [66, .45, 3,3, 15,3],
      [63, .8, 13,5, 3,5],
    ]);

  court(58, 'Weir of Glass',
    'Hold in the slit beside the weir until the north and south lanes open together.', 59, [
      '###################',
      '#K..g....#...g...E#',
      '#.####.#.#.#.####.#',
      '#......#...#......#',
      '#.####.##~##.####.#',
      '#..._....~...._...#',
      '###.##.#.~.#.##.###',
      '#......#...#......#',
      '#S..g..#.R.#..g...#',
      '###################',
    ], [
      [75, .55, 1,5, 1,1, 8,1],
      [71, .5, 17,5, 17,1, 10,1],
      [78, .4, 15,5, 3,5],
      [60, .9, 9,7, 9,3],
    ]);

  court(59, 'The Last Baffle',
    'Take the long dry loop for the relic. Cut back through the middle after the turn.', 62, [
      '###################',
      '#R....#.._..#....K#',
      '#.###.#.###.#.###.#',
      '#...#...g.g...#...#',
      '###.###..~..###.###',
      '#..._....~...._...#',
      '#.#.###..~..###.#.#',
      '#.#.....###.....#.#',
      '#S..g.........g..E#',
      '###################',
    ], [
      [73, .45, 3,7, 3,3, 1,3],
      [76, .6, 15,3, 15,7, 11,7],
      [69, .55, 5,3, 13,3],
      [80, .4, 16,5, 2,5],
    ]);

  court(60, 'Iris at High Tide',
    'Collect both seals from the wings. The central shadow lets the two tides pass.', 70, [
      '###################',
      '#K.....g.E.g.....K#',
      '#.####.##.##.####.#',
      '#..._....~...._...#',
      '###.###.~_~.###.###',
      '#........~........#',
      '#.####.##.##.####.#',
      '#...g....S....g...#',
      '#R....#.....#...._#',
      '###################',
    ], [
      [75, .5, 1,1, 8,1],
      [77, .55, 17,1, 10,1],
      [82, .45, 2,3, 16,3],
      [74, .65, 15,5, 1,5],
      [66, .8, 3,3, 3,5, 6,5, 6,7],
    ]);
  return courts;
}
