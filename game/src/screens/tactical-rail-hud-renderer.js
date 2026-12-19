export function renderTacticalRailHud(c, s) {
  // Use logical canvas units. The caller owns scrolling and input dispatch.
  const rail = s.railRect || {};
  const width = rail.width ?? rail.w ?? 288;
  const height = rail.height ?? rail.h ?? (s.height ?? c.canvas.height) - 112;
  const left = rail.x ?? (s.width ?? c.canvas.width) - width;
  const top = rail.y ?? 0;
  const hits = [];
  if (!(width > 0 && height > 0)) return hits;

  const ink = '#edf2df';
  const ash = '#a1b9b3';
  const mint = '#76e4bb';
  const gold = '#ebc475';
  const red = '#ff8979';
  const seam = '#314b49';
  const pad = 18;
  const end = width - pad;
  const span = end - pad;
  const guards = s.guards ?? s.wing?.guards ?? [];
  const bag = new Set(s.collected ?? []);
  const tasks = (s.objectives ?? s.wing?.objectives ?? []).map((entry, i) => {
    const task = typeof entry === 'string' ? { label: entry } : entry;
    const id = task.id ?? task.label ?? i;
    const goal = Math.max(1, Number(task.total) || 1);
    const count = Math.min(goal, Math.max(0, Number(task.count) || 0));
    return {
      id, goal, count,
      title: task.label ?? task.name ?? String(id),
      optional: !!task.optional,
      done: !!task.done || bag.has(id) || count >= goal
    };
  });
  const required = tasks.filter(task => !task.optional);
  const cleared = required.filter(task => task.done).length;
  const ready = s.exitOpen ?? (required.length > 0 && cleared === required.length);
  const lost = s.caught || s.phase === 'failed';
  const complete = s.escaped || s.phase === 'complete';
  const stages = ['ENTRY', 'HEIST', 'EXIT', 'CLEAR'];
  const stage = complete ? 3 : ready ? 2 : s.started || s.elapsed > 0 || cleared ? 1 : 0;
  const watch = guards.map((guard, index) => {
    const state = String(guard.state ?? 'patrol').toLowerCase();
    const asleep = guard.disabled || guard.stunned || state === 'sleep';
    const danger = guard.seesPlayer || state === 'chase' || state === 'alert';
    const level = asleep ? 0 : danger ? 1 : clamp(guard.suspicion ?? guard.alert ?? 0);
    const searching = level > 0 || state === 'search';
    return {
      id: guard.id ?? index,
      name: guard.name ?? 'Watch ' + serial(index + 1),
      angle: Number(guard.angle ?? guard.facing) || 0,
      level,
      status: asleep ? 'DOWN' : danger ? 'LOCK' : searching ? 'SCAN' : 'WALK',
      color: asleep ? ash : danger ? red : searching ? gold : mint
    };
  });
  const risk = watch.reduce((peak, guard) => Math.max(peak, guard.level), clamp(s.exposure));
  const accent = lost || risk >= 1 ? red : risk > 0 ? gold : mint;

  function clamp(value) {
    return Math.max(0, Math.min(1, Number(value) || 0));
  }

  function serial(number) {
    return String(number).padStart(2, '0');
  }

  function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }

  function line(x, y, x2, y2, color, weight = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.stroke();
  }

  function print(value, x, y, size, color, room, align = 'left') {
    if (room <= 0) return;
    c.font = '600 ' + size + 'px ui-monospace, monospace';
    c.textAlign = align;
    c.fillStyle = color;
    let label = String(value).slice(0, 128);
    if (c.measureText(label).width > room) {
      while (label && c.measureText(label + '…').width > room) label = label.slice(0, -1);
      label += '…';
    }
    c.fillText(label, x, y, room);
  }

  function heading(title, value, y) {
    line(pad, y, end, y, seam);
    print(title, pad, y + 17, 11, gold, span - 66);
    print(value, end, y + 17, 11, ash, 64, 'right');
  }

  function header() {
    const seconds = Math.max(0, Math.floor(s.elapsed || 0));
    const clock = serial(Math.floor(seconds / 60)) + ':' + serial(seconds % 60);
    print(s.court?.name ?? s.courtName ?? 'CONSERVATORY', pad, 22, 11, ash, span - 64);
    print(clock, end, 22, 12, ink, 62, 'right');
    print(s.wing?.name ?? s.wingName ?? 'Tactical watch', pad, 49, 19, ink, span);
    const gap = span / stages.length;
    stages.forEach((name, index) => {
      const x = pad + index * gap;
      const color = index < stage ? mint : index === stage ? gold : seam;
      box(x, 72, gap - 4, 3, color);
      print(name, x, 88, 10, index > stage ? ash : color, gap - 3);
    });
    const status = lost ? 'CAUGHT' : complete ? 'ESCAPED' :
      risk >= 1 ? 'DETECTED' : risk ? 'EXPOSED' : 'UNSEEN';
    print(status, pad, 117, 14, accent, span - 55);
    print(Math.round(risk * 100) + '%', end, 117, 13, accent, 54, 'right');
    const unit = span / 24;
    for (let i = 0; i < 24; i++) {
      box(pad + i * unit, 133, unit - 2, 6, i < risk * 24 ? accent : seam);
    }
  }

  function watchRow(guard, y) {
    const focused = guard.id === s.focusGuard;
    if (focused) box(8, y, width - 16, 34, '#1d3936');
    const center = y + 16;
    c.save();
    c.translate(pad + 10, center);
    c.rotate(guard.angle);
    c.beginPath();
    c.arc(0, 0, 9, 0, Math.PI * 2);
    c.strokeStyle = seam;
    c.lineWidth = 1;
    c.stroke();
    c.beginPath();
    c.moveTo(7, 0);
    c.lineTo(-4, -4);
    c.lineTo(-2, 0);
    c.lineTo(-4, 4);
    c.closePath();
    c.fillStyle = guard.color;
    c.fill();
    c.restore();
    print(guard.name, pad + 28, center - 3, 12, ink, span - 84);
    print(guard.status, end, center, 10, guard.color, 48, 'right');
    box(pad + 28, center + 8, span - 84, 2, seam);
    box(pad + 28, center + 8, (span - 84) * guard.level, 2, guard.color);
    hits.push({ type: 'guard', id: guard.id, x: left + 8, y: top + y,
      width: width - 16, height: 34 });
  }

  function checklistRow(task, y) {
    const color = task.done ? mint : task.optional ? ash : gold;
    const center = y + 14;
    c.strokeStyle = color;
    c.lineWidth = 1;
    c.strokeRect(pad, center - 6, 12, 12);
    if (task.done) {
      line(pad + 2, center, pad + 5, center + 3, mint, 2);
      line(pad + 5, center + 3, pad + 11, center - 4, mint, 2);
    }
    const tag = task.done ? 'OK' : task.goal > 1 ? task.count + '/' + task.goal :
      task.optional ? 'BONUS' : '';
    print(task.title, pad + 22, center, 12, task.done ? ash : ink, span - (tag ? 78 : 22));
    print(tag, end, center, 10, color, 53, 'right');
    hits.push({ type: 'objective', id: task.id, x: left + pad, y: top + y,
      width: span, height: 28 });
  }

  function rows(list, offset, y, budget, step, draw, empty) {
    const slots = Math.max(0, Math.floor(budget / step));
    const start = Math.max(0, Math.min(list.length - slots, Math.floor(offset || 0)));
    const shown = list.slice(start, start + slots);
    shown.forEach((item, index) => draw(item, y + step * index));
    if (!list.length && slots) print(empty, pad, y + 14, 11, ash, span);
    if (slots && slots < list.length) {
      const track = slots * step;
      box(width - 6, y, 2, track, seam);
      box(width - 6, y + track * start / list.length, 2, track * slots / list.length, gold);
    }
  }

  c.save();
  try {
    c.translate(left, top);
    c.beginPath();
    c.rect(0, 0, width, height);
    c.clip();
    c.textBaseline = 'middle';
    box(0, 0, width, height, '#0c1b1df5');
    box(0, 0, 1, height, seam);
    header();
    const available = Math.max(0, height - 258);
    const roster = Math.min(available, Math.max(available - Math.max(1, tasks.length) * 28,
      Math.min(Math.max(1, watch.length) * 34, available * 0.52)));
    heading('WATCH ROSTER', serial(watch.length), 155);
    rows(watch, s.watchOffset, 187, roster, 34, watchRow, 'No watch posted');
    heading('HEIST LIST', cleared + ' / ' + required.length, 190 + roster);
    rows(tasks, s.taskOffset, 222 + roster, available - roster, 28, checklistRow, 'No objectives');
    box(0, height - 34, width, 34, '#162c2c');
    print(complete ? 'Route secured' : lost ? 'Route interrupted' :
      ready ? 'Exit open' : 'Exit locked', pad, height - 17, 12, ready ? mint : gold, span);
  } finally {
    c.restore();
  }
  return hits;
}
