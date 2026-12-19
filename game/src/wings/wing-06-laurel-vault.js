export function getLaurelVaultCourts() {
  // Maps are read north to south. Each address resolves to a walkable
  // tile center, while collision and acoustic volumes use top-left origins.
  const tileSize = 48;
  const courts = [];
  const center = (x, y) => ({
    x: tileSize * (x + .5),
    y: tileSize * (y + .5),
  });

  function court(id, name, hint, par, map, routes) {
    const columns = map[0].length;
    const seals = [], shadows = [], walls = [], surfaces = [];
    const level = {
      id, number: id, name, wing: 6, wingName: 'Laurel Vault',
      par, parSeconds: par, hint, map, tileSize,
      width: columns * tileSize, height: map.length * tileSize,
      walls, surfaces, shadows, seals,
      ambience: 'vault',
      palette: { stone: '#343f39', water: '#285651', light: '#eab963' },
    };

    map.forEach((row, y) => {
      if (row.length !== columns) throw new Error('Uneven vault course ' + id);
      for (let x = 0; x < columns; x++) {
        const cell = row[x];
        const position = center(x, y);
        if (cell === 'K') seals.push({ ...position, id: id + '-' + seals.length });
        if (cell === 'E') level.exit = position;
        if (cell === 'S') level.spawn = level.start = position;
        if (cell === 'R') level.relic = position;
        if (!'#_g~'.includes(cell)) continue;

        let next = x + 1;
        while (row[next] === cell) next++;
        const rect = {
          x: x * tileSize, y: y * tileSize,
          w: (next - x) * tileSize, h: tileSize,
        };
        switch (cell) {
          case '#': walls.push({ ...rect, material: 'stone' }); break;
          case '_': shadows.push({ ...rect, visibility: .28 }); break;
          case 'g': surfaces.push({ ...rect, type: 'gravel', noise: 1.7 }); break;
          case '~': surfaces.push({ ...rect, type: 'water', noise: 1.25 }); break;
        }
        x = next - 1;
      }
    });

    level.seal = seals[0];
    level.guards = routes.map(([speed, pause, ...steps], index) => {
      const path = [];
      for (let i = 0; i < steps.length; i += 2) {
        path.push(center(steps[i], steps[i + 1]));
      }
      const [first, next] = path;
      return {
        id: id + ':warden:' + index, ...first, path, patrol: path,
        speed, pause, mode: 'pingpong',
        angle: Math.atan2(next.y - first.y, next.x - first.x),
        fov: Math.PI * .45, range: tileSize * 5.75, hearing: tileSize * 4,
      };
    });
    courts.push(level);
  }

  court(61, 'Bronze Vestibule',
    'The wardens see past the first pillar. Wait one recess deeper before crossing.', 51, [
      '###################',
      '#S...#....g....#.E#',
      '#.##.#.#######.#..#',
      '#...._........._..#',
      '#.####.##.##.####.#',
      '#......#...#......#',
      '###.##.#.K.#.##.###',
      '#...gg.#...#.gg...#',
      '#R......_._.......#',
      '###################',
    ], [
      [74, .6, 2,3, 16,3],
      [68, .75, 6,5, 1,5, 1,1],
      [70, .5, 12,5, 17,5, 17,2],
      [63, .8, 15,8, 3,8],
    ]);

  court(62, 'Gilded Roots',
    'Follow the west patrol up its branch. The root chamber opens on the right.', 54, [
      '###################',
      '#..K....#..g.....R#',
      '#.#####.#.#####.#.#',
      '#..._...#..._...#.#',
      '#.#.###.###.###.#.#',
      '#.#......g......#.#',
      '#.#####.###.#####.#',
      '#...._...~..._....#',
      '#S.#...#...#...#.E#',
      '###################',
    ], [
      [70, .55, 1,7, 1,1, 6,1],
      [75, .45, 17,1, 17,7, 12,7],
      [80, .6, 4,5, 15,5],
      [64, .9, 11,3, 11,7],
    ]);

  court(63, 'Processional',
    'Three aisles run in opposite rhythms. Change aisles behind the stone screens.', 56, [
      '###################',
      '#R......g.g......E#',
      '###.####...####.###',
      '#..._..#...#.._...#',
      '#.#.##.#.K.#.##.#.#',
      '#.................#',
      '#.####.#####.####.#',
      '#......g._.g......#',
      '#S.##...###...##..#',
      '###################',
    ], [
      [78, .6, 2,1, 16,1],
      [83, .35, 17,5, 1,5],
      [73, .55, 4,7, 17,7],
      [61, 1, 9,2, 9,5],
    ]);

  court(64, 'Fallen Capital',
    'The broken column leaves a narrow approach to the seal from below.', 58, [
      '###################',
      '#..g...#...#....K.#',
      '#.####.#.R.#.####.#',
      '#......#...#......#',
      '#.##.#####.###.##.#',
      '#.._....g....._...#',
      '#.####.###.####.#.#',
      '#....#..~..#....#.#',
      '#S.#.........g...E#',
      '###################',
    ], [
      [74, .65, 6,3, 1,3, 1,7],
      [79, .45, 12,3, 17,3, 17,1],
      [82, .5, 16,5, 3,5],
      [68, .9, 5,8, 14,8],
    ]);

  court(65, 'The Laurel Press',
    'Let the two short patrols meet before slipping through the press to the far seal.', 63, [
      '###################',
      '#K....g..#..g....K#',
      '#.###.##.#.##.###.#',
      '#...#...._....#...#',
      '###.#.#######.#.###',
      '#...#....R....#...#',
      '#.###.##.~.##.###.#',
      '#....._....._.....#',
      '#S..#...###...#..E#',
      '###################',
    ], [
      [76, .4, 1,3, 3,3, 3,5],
      [73, .65, 17,3, 15,3, 15,5],
      [80, .5, 5,1, 5,3, 9,3],
      [78, .45, 13,1, 13,3, 9,3],
      [71, .8, 16,7, 2,7],
    ]);

  court(66, 'Coin Rain',
    'The gravel bed cuts the trip in half. Cross while the gallery watch is at its limit.', 61, [
      '###################',
      '#R...#...E...#...K#',
      '#.##.#.#####.#.##.#',
      '#.._..........._..#',
      '##.###.ggggg.###.##',
      '#......ggggg......#',
      '#.####.ggggg.####.#',
      '#...._......._....#',
      '#S.#...#####...#..#',
      '###################',
    ], [
      [85, .5, 2,3, 16,3],
      [73, .6, 1,5, 6,5, 6,3],
      [76, .45, 17,5, 12,5, 12,7],
      [79, .55, 15,7, 3,7],
    ]);

  court(67, 'Archivist’s Knot',
    'Use the middle shelf to switch sides. Both outer corridors lead back to the ledger.', 66, [
      '###################',
      '#S....#..K..#....R#',
      '###.#.#.###.#.#.###',
      '#...#..._._...#...#',
      '#.#####.#.#.#####.#',
      '#.......#.#.......#',
      '#.#####.#.#.#####.#',
      '#...g...._....g...#',
      '#K..#..##.##..#..E#',
      '###################',
    ], [
      [75, .55, 3,1, 3,3, 1,3],
      [78, .4, 15,1, 15,3, 17,3],
      [72, .6, 7,3, 7,7, 3,7],
      [74, .65, 11,7, 11,3, 6,3],
      [81, .5, 17,5, 17,7, 10,7],
    ]);

  court(68, 'Cold Treasury',
    'Step into the old cooling channel after the keeper faces the treasury door.', 67, [
      '###################',
      '#..K...._._....K..#',
      '#.####.#####.####.#',
      '#....#..~~~..#....#',
      '#.##.##.~R~.##.##.#',
      '#.......~~~.......#',
      '###.###.###.###.###',
      '#..._....g...._...#',
      '#S....##...##....E#',
      '###################',
    ], [
      [77, .5, 1,3, 1,1, 8,1],
      [80, .6, 17,3, 17,1, 10,1],
      [83, .4, 15,5, 2,5],
      [69, .75, 7,3, 7,7],
      [76, .5, 12,7, 3,7],
    ]);

  court(69, 'Thorn Crown',
    'Take the outer points of the crown first. Save the exposed center for the return.', 69, [
      '###################',
      '#K...#...R...#...K#',
      '#.##.#.##.##.#.##.#',
      '#...._......._....#',
      '###.###.#.#.###.###',
      '#...#...#.#...#...#',
      '#.#.#.###.###.#.#.#',
      '#......g...g......#',
      '#S..##...E...##.._#',
      '###################',
    ], [
      [81, .5, 1,1, 1,3, 7,3],
      [79, .45, 17,1, 17,3, 11,3],
      [64, .85, 9,1, 9,7],
      [76, .6, 3,3, 3,7, 8,7],
      [78, .55, 15,3, 15,7, 10,7],
    ]);

  court(70, 'Keeper of Names',
    'The keeper turns inside the alcove. Move between the inscriptions during that pause.', 71, [
      '###################',
      '#R..g....#....g..E#',
      '#.####.#.#.#.####.#',
      '#.._...#...#..._..#',
      '#.####.##K##.####.#',
      '#.................#',
      '#.###.#######.###.#',
      '#...#...._....#...#',
      '#S....g.....g....K#',
      '###################',
    ], [
      [76, .6, 1,1, 1,5, 6,5],
      [82, .45, 17,2, 17,5, 12,5],
      [70, 1, 9,3, 9,5, 14,5],
      [84, .35, 15,8, 3,8],
      [68, .7, 5,7, 13,7],
    ]);

  court(71, 'Wreath of Silence',
    'The outer ring is quiet but exposed. Break sight at the four leaf-shaped recesses.', 74, [
      '###################',
      '#S...............K#',
      '#.####.#####.####.#',
      '#.#._..g...g.._.#.#',
      '#.#.###.#R#.###.#.#',
      '#.#._...#.#..._.#.#',
      '#.####.##.##.####.#',
      '#K...............E#',
      '#...##..~~~..##...#',
      '###################',
    ], [
      [82, .5, 5,1, 17,1, 17,5],
      [80, .55, 13,7, 1,7, 1,3],
      [72, .45, 3,3, 15,3],
      [67, .8, 6,1, 6,3, 7,3, 7,5],
      [71, .65, 12,7, 12,5, 15,5],
      [63, .9, 9,4, 9,8],
    ]);

  court(72, 'The Unclaimed Laurel',
    'Gather the three seals along the perimeter. Time the final climb between paired wardens.', 84, [
      '###################',
      '#K...g...E...g...K#',
      '#.##.###...###.##.#',
      '#..._...._...._...#',
      '###.###.#R#.###.###',
      '#.......#.#.......#',
      '#.###.#.#.#.#.###.#',
      '#..._..g...g.._...#',
      '#K.#.....S.....#..#',
      '###################',
    ], [
      [84, .45, 1,1, 8,1],
      [81, .55, 17,1, 10,1],
      [87, .4, 2,3, 16,3],
      [78, .6, 7,5, 1,5, 1,7],
      [80, .55, 11,5, 17,5, 17,7],
      [70, .8, 9,3, 9,7, 13,7],
    ]);
  return courts;
}
