export function renderToolBeltFooter(c, s) {
  // Pointer coordinates and returned targets share the canvas logical coordinate system.
  // Pass a one-frame pointer.clicked flag to dispatch onSelectTool once per click.
  const rect = s.footerRect ?? {};
  const width = rect.width ?? rect.w ?? (s.width ?? c.canvas.width) - (s.railWidth ?? 288);
  const height = rect.height ?? rect.h ?? 112;
  const left = rect.x ?? 0;
  const top = rect.y ?? (s.height ?? c.canvas.height) - height;
  const pointer = s.pointer ?? {};
  const targets = [];
  if (!(width > 0 && height > 0)) return targets;

  const mint = '#80ebc1';
  const gold = '#f1ca80';
  const dim = '#74928e';
  const ink = '#e5f2e8';
  const edge = '#34514e';
  const night = '#09191a';
  const tau = Math.PI * 2;
  const defaults = [
    ['veil', 'Veil', veil],
    ['chime', 'Chime', chime],
    ['decoy', 'Decoy', decoy],
    ['prism', 'Prism', prism],
    ['hook', 'Hook', hook],
    ['pulse', 'Pulse', pulse]
  ];
  const scale = Math.min(1, width / 600, height / 112);
  const logicalWidth = width / scale;
  const logicalHeight = height / scale;
  const pitch = Math.min(148, (logicalWidth - 24) / 6);
  const origin = (logicalWidth - pitch * 6) / 2;
  const baseline = (logicalHeight - 112) / 2;
  const collection = s.tools ?? [];
  let selection;

  function fill(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }

  function text(value, x, y, size, color, maxWidth, align = 'center') {
    c.fillStyle = color;
    c.font = '600 ' + size + 'px ui-monospace, monospace';
    c.textAlign = align;
    c.fillText(String(value), x, y, maxWidth);
  }

  function stroke(points, close = false) {
    c.beginPath();
    points.forEach(([x, y], i) => {
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    });
    if (close) c.closePath();
    c.stroke();
  }

  function arc(x, y, radius, start = 0, sweep = tau) {
    if (sweep <= 0) return;
    c.beginPath();
    c.arc(x, y, radius, start, start + sweep);
    c.stroke();
  }

  function veil() {
    stroke([[-11, -6], [0, -10], [11, -6], [9, 4], [0, 10], [-9, 4]], true);
    stroke([[-7, -2], [-2, 0], [-5, 2]]);
    stroke([[7, -2], [2, 0], [5, 2]]);
    stroke([[-2, 6], [2, 6]]);
  }

  function chime() {
    arc(0, -2, 7, Math.PI, Math.PI);
    stroke([[-7, -2], [-7, 2], [-10, 6], [10, 6], [7, 2], [7, -2]]);
    arc(0, 7, 3, 0, Math.PI);
    stroke([[0, -9], [0, -11]]);
    stroke([[10, -7], [12, -9]]);
    stroke([[-10, -7], [-12, -9]]);
  }

  function decoy() {
    arc(-3, -5, 4);
    arc(-3, 9, 8, Math.PI, Math.PI);
    stroke([[-11, 9], [5, 9]]);
    arc(3, -5, 4, -1.5, 2.9);
    arc(3, 9, 8, -1.4, 1.4);
  }

  function prism() {
    stroke([[0, -11], [11, 7], [-11, 7]], true);
    stroke([[-12, -2], [-5, -2], [0, 0], [12, -5]]);
    stroke([[0, 0], [12, 1]]);
    stroke([[0, 0], [4, 7]]);
  }

  function hook() {
    arc(0, -8, 3);
    stroke([[0, -5], [0, 8]]);
    arc(0, -1, 10, 0, Math.PI);
    stroke([[-12, 3], [-10, -3], [-5, 1]]);
    stroke([[12, 3], [10, -3], [5, 1]]);
  }

  function pulse() {
    arc(0, 0, 2);
    for (const r of [6, 11]) {
      arc(0, 0, r, -0.95, 1.9);
      arc(0, 0, r, Math.PI - 0.95, 1.9);
    }
  }

  function readSlot([key, title, icon], index) {
    const entry = collection[index] ?? collection[key];
    const tool = typeof entry === 'string' ? { name: entry } : entry ?? {};
    const id = tool.id ?? key;
    const remaining = Math.max(0, Number(tool.remaining ?? tool.cooldown ?? 0) || 0);
    const duration = Math.max(remaining, Number(tool.duration ?? tool.maxCooldown) || 0);
    const capacity = Math.max(0, Math.floor(tool.capacity ?? tool.maxCharges ?? tool.charges ?? 0));
    const charges = Math.max(0, Math.floor(tool.charges ?? capacity));
    const locked = tool.locked || tool.disabled || (s.tools != null && entry == null);
    const empty = tool.charges != null && charges === 0;
    const selected = s.selectedTool === id || s.selectedTool === index;
    const ready = !locked && !empty && !remaining;
    const glyph = defaults.find(([name]) => name === id)?.[2] ?? icon;
    return {
      id, index, selected, ready, remaining, capacity, charges, glyph,
      name: tool.name ?? tool.label ?? title,
      key: tool.key ?? index + 1,
      ratio: duration ? remaining / duration : 0,
      status: locked ? 'LOCK' : remaining ? Math.ceil(remaining) + 's' : empty ? 'EMPTY' : ''
    };
  }

  function pips(slot, color) {
    if (!slot.capacity) {
      text(slot.status || '∞', 0, 74, 11, color, pitch - 20);
      return;
    }
    if (slot.capacity > 9) {
      text(slot.charges + ' / ' + slot.capacity, 0, 74, 10, color, pitch - 20);
      return;
    }
    const step = Math.min(11, (pitch - 24) / slot.capacity);
    for (let i = 0; i < slot.capacity; i++) {
      const x = (i - slot.capacity / 2) * step;
      fill(x + 1, 72, step - 2, 4, i < slot.charges ? color : edge);
    }
  }

  function renderSlot(slot) {
    const x = origin + slot.index * pitch + 3;
    const w = pitch - 6;
    const target = {
      id: slot.id, index: slot.index, enabled: slot.ready,
      x: left + x * scale, y: top + (baseline + 6) * scale,
      width: w * scale, height: 78 * scale
    };
    const hover = pointer.x >= target.x && pointer.x < target.x + target.width &&
      pointer.y >= target.y && pointer.y < target.y + target.height;
    targets.push({ ...target, hover, selected: slot.selected });
    if (slot.ready && ((hover && pointer.clicked) || s.pressedKey === String(slot.key))) {
      selection = slot;
    }
    const color = slot.selected ? gold : !slot.ready ? dim : hover ? ink : mint;
    c.save();
    c.translate(x + w / 2, 0);
    fill(-w / 2, 6, w, 78, slot.selected ? '#29352d' : hover ? '#203e3c' : '#112828');
    fill(-w / 2, 6, w, slot.selected || hover ? 2 : 1, slot.selected || hover ? color : edge);
    text(slot.key, 8 - w / 2, 19, 11, color, 18, 'left');
    c.lineWidth = 2;
    c.strokeStyle = edge;
    arc(0, 30, 18);
    c.strokeStyle = slot.remaining ? gold : color;
    arc(0, 30, 18, -Math.PI / 2, tau * (1 - slot.ratio));
    if (slot.status) {
      text(slot.status, 0, 30, 10, slot.remaining ? gold : dim, 31);
    } else {
      c.save();
      c.translate(0, 30);
      c.lineWidth = 1.6;
      slot.glyph();
      c.restore();
    }
    text(slot.name, 0, 59, 12, slot.ready ? ink : dim, w - 10);
    pips(slot, color);
    c.restore();
  }

  function scaleStrip() {
    const zoom = Math.max(0.01, Number(s.zoom) || 1);
    const tile = Math.max(1, Number(s.tileSize) || 32) * zoom / scale;
    const room = pitch * 6 - 160;
    const unit = Math.pow(2, Math.ceil(Math.log2(12 / tile)));
    const gap = tile * unit;
    const ticks = Math.floor(room / gap);
    const x = origin + 76;
    text(Math.round(zoom * 100) + '%', origin + 4, 99, 11, dim, 62, 'left');
    fill(x, 102, gap * ticks, 1, edge);
    for (let i = 0; i <= ticks; i++) {
      const major = i % 4 === 0 || i === ticks;
      fill(x + i * gap, major ? 93 : 98, 1, major ? 10 : 5, major ? mint : dim);
    }
    const distance = Number((ticks * unit).toPrecision(3));
    text(distance + ' tiles', origin + pitch * 6 - 4, 99, 10, dim, 78, 'right');
  }

  c.save();
  try {
    c.translate(left, top);
    c.scale(scale, scale);
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineCap = 'round';
    fill(0, 0, logicalWidth, logicalHeight, night);
    fill(0, 0, logicalWidth, 1, edge);
    c.translate(0, baseline);
    defaults.map(readSlot).forEach(renderSlot);
    scaleStrip();
  } finally {
    c.restore();
  }
  if (selection) s.onSelectTool?.(selection.id, selection.index);
  return targets;
}
