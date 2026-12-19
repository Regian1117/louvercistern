export function renderRouteReplayTelemetry(c, s, rect) {
  // Sample times, event times and replayTime are seconds on the same clock.
  // Each sample describes visibility until the following sample.
  const replay = s.replay ?? s;
  const raw = Array.isArray(replay) ? replay : replay.samples ?? replay.route ?? replay.trail ?? [];
  const events = replay.events ?? s.events ?? [];
  const left = rect.x ?? 0;
  const top = rect.y ?? 0;
  const width = rect.width ?? rect.w;
  const height = rect.height ?? rect.h;
  if (!(width > 0 && height > 0)) return null;

  const green = '#69f5b6';
  const gold = '#ffcf72';
  const coral = '#ff8677';
  const paper = '#e2f2e9';
  const muted = '#94b4af';
  const dark = '#0b1c20';
  const track = '#314a4a';
  const samples = [];
  const markers = [];
  const pad = Math.min(20, width / 10);
  const mapTop = Math.min(52, height * 0.2);
  const mapHeight = Math.max(1, height - mapTop - Math.min(98, height * 0.36));
  const mapWidth = width - pad * 2;
  const timelineY = height - Math.min(47, height * 0.18);
  const timeline = { x: left + pad, y: top + timelineY - 9, width: mapWidth, height: 18 };

  function timeOf(item, fallback) {
    const n = Number(item.t ?? item.time ?? fallback);
    return Number.isFinite(n) ? Math.max(0, n) : fallback;
  }

  function clock(seconds) {
    const ticks = Math.floor(seconds * 10);
    const mins = String(Math.floor(ticks / 600)).padStart(2, '0');
    const secs = String(Math.floor(ticks / 10) % 60).padStart(2, '0');
    return mins + ':' + secs + '.' + ticks % 10;
  }

  for (const [index, point] of raw.entries()) {
    if (!point) continue;
    const x = point.x ?? point[0];
    const y = point.y ?? point[1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    samples.push({
      x, y, t: timeOf(point, index * (replay.interval ?? 1)),
      seen: !!(point.seen ?? point.detected ?? point.exposed),
      cut: !!point.teleport || !!point.breakBefore
    });
  }
  samples.sort((a, b) => a.t - b.t);
  const first = samples[0];
  const last = samples[samples.length - 1];
  const start = first?.t ?? 0;
  const duration = (last?.t ?? 0) - start;
  const cursor = Math.min(start + duration, Math.max(start, timeOf({
    t: s.replayTime ?? replay.cursor
  }, start + duration)));
  const bounds = replay.bounds ?? s.worldBounds;
  let minX = first?.x ?? 0;
  let maxX = minX;
  let minY = first?.y ?? 0;
  let maxY = minY;
  let distance = 0;
  let hidden = 0;
  let sightings = 0;
  samples.forEach((sample, index) => {
    minX = Math.min(minX, sample.x);
    maxX = Math.max(maxX, sample.x);
    minY = Math.min(minY, sample.y);
    maxY = Math.max(maxY, sample.y);
    const prev = samples[index - 1];
    if (sample.seen && !prev?.seen) sightings++;
    if (!prev) return;
    if (!prev.seen) hidden += sample.t - prev.t;
    if (!sample.cut) distance += Math.hypot(sample.x - prev.x, sample.y - prev.y);
  });
  if (bounds) {
    minX = bounds.x ?? 0;
    minY = bounds.y ?? 0;
    maxX = minX + (bounds.width ?? bounds.w);
    maxY = minY + (bounds.height ?? bounds.h);
  }
  const zoom = Math.min(mapWidth / Math.max(1, maxX - minX),
    mapHeight / Math.max(1, maxY - minY)) * 0.86;
  const ox = width / 2 - (minX + maxX) * zoom / 2;
  const oy = mapTop + mapHeight / 2 - (minY + maxY) * zoom / 2;

  function at(t) {
    if (!first) return null;
    let low = 0;
    let high = samples.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (samples[mid].t <= t) low = mid + 1;
      else high = mid;
    }
    const a = samples[Math.max(0, low - 1)];
    const b = samples[low];
    if (!b || b.cut || t <= a.t) return a;
    const f = (t - a.t) / (b.t - a.t);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, seen: a.seen, t };
  }

  function tick(t) {
    return pad + (duration ? (t - start) / duration : 0) * mapWidth;
  }

  function label(value, x, y, color, size, room, align = 'left') {
    c.font = '600 ' + size + 'px ui-monospace, monospace';
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(String(value), x, y, Math.max(1, room));
  }

  function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }

  function dot(point, radius, color) {
    c.beginPath();
    c.arc(ox + point.x * zoom, oy + point.y * zoom, radius, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = dark;
    c.stroke();
  }

  function segment(a, b, color, weight) {
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.beginPath();
    c.moveTo(ox + a.x * zoom, oy + a.y * zoom);
    c.lineTo(ox + b.x * zoom, oy + b.y * zoom);
    c.stroke();
  }

  function backdrop() {
    box(pad, mapTop, mapWidth, mapHeight, '#10282b');
    const step = Math.max(18, Math.min(52, mapWidth / 14));
    for (let x = width / 2 % step; x < width; x += step) {
      box(x, mapTop, 1, mapHeight, '#193638');
    }
    for (let y = mapTop; y < mapTop + mapHeight; y += step) {
      box(pad, y, mapWidth, 1, '#193638');
    }
    for (const wall of replay.walls ?? s.walls ?? []) {
      box(ox + wall.x * zoom, oy + wall.y * zoom,
        (wall.width ?? wall.w ?? 1) * zoom, (wall.height ?? wall.h ?? 1) * zoom, '#395052');
    }
  }

  function trail() {
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1];
      const b = samples[i];
      if (b.cut) continue;
      if (b.t > cursor) segment(a, b, '#526967', 1.5);
      if (a.t > cursor) continue;
      const stop = b.t > cursor ? at(cursor) : b;
      segment(a, stop, a.seen ? '#ff867729' : '#69f5b624', 8);
      segment(a, stop, a.seen ? coral : green, 2.6);
    }
    dot(first, 4, paper);
    for (const [index, event] of events.entries()) {
      const t = timeOf(event, start);
      if (t < start || t > start + duration) continue;
      const point = Number.isFinite(event.x) && Number.isFinite(event.y) ? event : at(t);
      const x = ox + point.x * zoom;
      const y = oy + point.y * zoom;
      markers.push({ index, t, x: left + x, y: top + y, label: event.label ?? event.type ?? 'Event' });
      if (t > cursor) continue;
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      box(-5, -5, 10, 10, dark);
      box(-3.5, -3.5, 7, 7, gold);
      c.restore();
    }
    const current = at(cursor);
    dot(current, 6, paper);
    dot(current, 3, current.seen ? coral : green);
  }

  function scrubber() {
    box(pad, timelineY - 2, mapWidth, 4, track);
    samples.slice(1).forEach((sample, i) => {
      const a = samples[i];
      box(tick(a.t), timelineY - 2, tick(sample.t) - tick(a.t), 4, a.seen ? coral : green);
    });
    for (const event of markers) box(tick(event.t) - 1, timelineY - 7, 2, 14, gold);
    box(tick(cursor) - 1.5, timelineY - 10, 3, 20, paper);
    label(clock(cursor - start), pad, timelineY + 22, paper, 11, mapWidth / 3);
    label(clock(duration), width - pad, timelineY + 22, muted, 11, mapWidth / 3, 'right');
    const focus = markers.find(event => event.index === s.focusEvent);
    label(focus?.label ?? markers.length + ' events', width / 2, timelineY + 22,
      gold, 11, mapWidth / 3, 'center');
  }

  c.save();
  try {
    c.translate(left, top);
    c.beginPath();
    c.rect(0, 0, width, height);
    c.clip();
    c.textBaseline = 'middle';
    c.lineCap = 'round';
    box(0, 0, width, height, dark);
    label('ROUTE REPLAY', pad, mapTop / 2, paper, 14, mapWidth * 0.45);
    label(sightings + ' sightings', width - pad, mapTop / 2, sightings ? coral : muted,
      12, mapWidth * 0.5, 'right');
    c.save();
    c.beginPath();
    c.rect(pad, mapTop, mapWidth, mapHeight);
    c.clip();
    backdrop();
    if (first) trail();
    else label('No route recorded', width / 2, mapTop + mapHeight / 2, muted, 13, mapWidth, 'center');
    c.restore();
    const percent = duration ? Math.round(hidden * 100 / duration) : first && !first.seen ? 100 : 0;
    label(percent + '% unseen', pad, timelineY - 24, green, 12, mapWidth / 2);
    label(distance.toFixed(1) + ' units', width - pad, timelineY - 24, muted, 12, mapWidth / 2, 'right');
    scrubber();
  } finally {
    c.restore();
  }
  return { timeline, markers, start, duration, cursor, hidden, distance, sightings, position: at(cursor) };
}
