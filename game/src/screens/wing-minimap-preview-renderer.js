export function renderWingMinimapPreview(c, wing, rect, active) {
  // Grid strings use # for masonry, space for void and ~ for water.
  // Object positions use tile indices, with fractional positions allowed.
  const width = rect.width ?? rect.w;
  const height = rect.height ?? rect.h;
  const left = rect.x ?? 0;
  const top = rect.y ?? 0;
  const grid = wing.grid ?? wing.map ?? wing.tiles ?? [];
  const rows = grid.length || wing.height || 0;
  const cols = grid.length ? grid.reduce((n, row) => Math.max(n, row.length), 0) : wing.width || 0;
  if (!(width > 0 && height > 0 && rows > 0 && cols > 0)) return null;

  const title = wing.name ?? wing.title;
  const header = title && height > 95 ? 32 : 0;
  const margin = Math.min(14, width / 10, height / 10);
  const lift = 1.25;
  const unit = Math.min(
    (width - margin * 2) / (rows + cols),
    (height - header - margin * 2) / ((rows + cols) / 2 + lift + 0.6)
  );
  const centerX = width / 2 - (cols - rows) * unit / 2;
  const centerY = header + (height - header) / 2 - (rows + cols) * unit / 4 + unit * 0.35;
  const emerald = '#7ef6c9';
  const amber = '#ffd18a';
  const coral = '#ff9580';
  const ivory = '#edfff0';
  const border = active ? emerald : '#385854';
  const features = new Map();
  const cells = [];
  const locations = [];

  function project(x, y, z = 0) {
    return [centerX + (x - y) * unit, centerY + ((x + y) * 0.5 - z) * unit];
  }

  function key(x, y) {
    return Math.floor(y) * cols + Math.floor(x);
  }

  function add(point, type) {
    if (point == null) return;
    const x = point.x ?? point[0];
    const y = point.y ?? point[1];
    if (!(x >= 0 && y >= 0 && x < cols && y < rows)) return;
    const id = key(x, y);
    if (!features.has(id)) features.set(id, new Map());
    features.get(id).set(type, { type, x, y, angle: Number(point.angle) || 0 });
  }

  function path(points, color, outline, thickness = 1) {
    c.beginPath();
    points.forEach(([x, y], index) => {
      if (!index) c.moveTo(x, y);
      else c.lineTo(x, y);
    });
    if (color) {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = thickness;
      c.stroke();
    }
  }

  function diamond(x, y, z, inset = 0) {
    return [
      project(x + inset, y + inset, z),
      project(x + 1 - inset, y + inset, z),
      project(x + 1 - inset, y + 1 - inset, z),
      project(x + inset, y + 1 - inset, z)
    ];
  }

  function slab(x, y, base, ceiling, colors, inset = 0) {
    const upper = diamond(x, y, ceiling, inset);
    const lower = diamond(x, y, base, inset);
    path([upper[1], upper[2], lower[2], lower[1]], colors[1]);
    path([upper[2], upper[3], lower[3], lower[2]], colors[2]);
    path(upper, colors[0], '#091e2270', Math.min(0.7, unit / 8));
  }

  function readGrid() {
    const symbols = { S: 'start', E: 'exit', G: 'guard', '*': 'loot', K: 'key' };
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const tile = grid.length ? grid[y]?.[x] : '.';
        if (tile == null || tile === ' ') continue;
        const value = tile.type ?? tile;
        const wall = value === '#' || value === 1 || value === 'wall' || tile.solid;
        const water = value === '~' || value === 'water';
        const hedge = value === 'H' || value === 'hedge';
        const symbol = symbols[value];
        if (symbol) add({ x, y }, symbol);
        cells.push({ x, y, wall, water, hedge, depth: x + y });
      }
    }
    add(wing.start ?? wing.spawn, 'start');
    add(wing.exit, 'exit');
    for (const guard of wing.guards ?? []) add(guard, 'guard');
    for (const item of wing.objectives ?? wing.loot ?? []) {
      if (!item.done) add(item, 'loot');
    }
    for (const door of wing.doors ?? []) add(door, 'door');
    add(wing.player, 'player');
    cells.sort((a, b) => a.depth - b.depth || a.x - b.x);
  }

  function ground(cell) {
    const { x, y, water } = cell;
    const alternate = (x + y) % 2;
    const color = water ? '#215467' : alternate ? '#39645d' : '#426f66';
    slab(x, y, -0.33, 0, [color, '#122e34', '#1e4141']);
    if (water && unit > 4) {
      path([project(x + 0.2, y + 0.3), project(x + 0.65, y + 0.3)], null, '#7dbebe');
      path([project(x + 0.45, y + 0.7), project(x + 0.8, y + 0.7)], null, '#5194aa');
    }
  }

  function architecture(cell) {
    const { x, y, hedge, wall } = cell;
    if (wall) {
      slab(x, y, 0, 0.75, ['#91a69b', '#364c50', '#536965']);
      if (unit > 5) {
        slab(x, y, 0.75, 0.85, ['#b1c1ad', '#657b76', '#83958b'], 0.04);
      }
    } else if (hedge) {
      slab(x, y, 0, 0.53, ['#629976', '#204932', '#356049'], 0.07);
      path(diamond(x, y, 0.56, 0.24), '#81af79');
    }
  }

  function marker(feature) {
    const { x, y, type, angle } = feature;
    const [u, v] = project(x + 0.5, y + 0.5, 0.08);
    const radius = Math.max(1.6, Math.min(7, unit * 0.55));
    const tint = { guard: coral, loot: amber, key: amber, exit: emerald,
      start: ivory, player: emerald, door: '#d99d61' }[type];
    locations.push({ type, x: left + u, y: top + v, tileX: x, tileY: y });
    c.save();
    c.translate(u, v);
    c.scale(radius, radius);
    if (type === 'guard') {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      c.rotate(Math.atan2((dx + dy) / 2, dx - dy));
      path([[1.35, 0], [-0.8, 0.8], [-0.5, 0], [-0.8, -0.8]], tint, '#462c2a', 0.2);
    } else if (type === 'loot' || type === 'key') {
      path([[0, -1.8], [1, -0.6], [0, 0.6], [-1, -0.6]], tint, '#553f22', 0.2);
      path([[0, -1.45], [0.6, -0.6], [0, -0.6]], ivory);
    } else if (type === 'exit' || type === 'door') {
      path([[-1, 0.5], [-1, -1], [0.8, -1.9], [0.8, -0.4]], null, tint, 0.38);
      path([[-1, 0.5], [0.8, -0.4]], null, tint, 0.2);
    } else {
      c.beginPath();
      c.arc(0, -0.3, 0.85, 0, Math.PI * 2);
      c.fillStyle = type === 'player' ? tint : '#163532';
      c.fill();
      c.lineWidth = 0.3;
      c.strokeStyle = tint;
      c.stroke();
    }
    c.restore();
  }

  function route() {
    if (!active || !wing.route?.length) return;
    const points = wing.route.map(point =>
      project((point.x ?? point[0]) + 0.5, (point.y ?? point[1]) + 0.5, 0.04));
    c.save();
    c.setLineDash([3, 3]);
    path(points, null, emerald, 1.5);
    c.restore();
  }

  function frame() {
    c.fillStyle = active ? '#102b2a' : '#0c2022';
    c.fillRect(0, 0, width, height);
    c.strokeStyle = border;
    c.lineWidth = 1;
    c.strokeRect(0.5, 0.5, width - 1, height - 1);
    if (!header) return;
    c.fillStyle = active ? ivory : '#adc5bc';
    c.font = '600 12px ui-monospace, monospace';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(title, margin, 18, Math.max(1, width - margin * 2 - 18));
    c.fillStyle = border;
    c.fillRect(width - margin - 7, 15, 6, 6);
  }

  readGrid();
  c.save();
  try {
    c.translate(left, top);
    c.beginPath();
    c.rect(0, 0, width, height);
    c.clip();
    c.lineJoin = 'round';
    frame();
    if (!active) c.globalAlpha *= 0.72;
    cells.forEach(ground);
    route();
    cells.forEach(architecture);
    for (const group of features.values()) {
      for (const point of group.values()) marker(point);
    }
  } finally {
    c.restore();
  }
  return { unit, locations, origin: { x: left + centerX, y: top + centerY } };
}
