export function loadOrSaveCampaignProgress(action, payload) {
  // load, save (merge), record (one result), audio, reset, export and import.
  // Return a detached snapshot with storage diagnostics for the settings screen.
  const options = payload ?? {};
  const key = 'louvercistern.campaign';
  const backup = key + '.previous';
  const version = 2;
  const limit = 256 * 1024;
  const ranks = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+', 'SS', 'SSS'];
  const protectedNames = new Set(['__proto__', 'prototype', 'constructor']);
  let storage;
  let recovered = false;
  let persisted = false;
  let source = null;
  let error = null;

  function dictionary() {
    return Object.create(null);
  }

  function blank() {
    return {
      version, revision: 0, updatedAt: 0, currentCourt: null,
      courts: dictionary(), grades: dictionary(), medals: dictionary(),
      audio: { muted: false, music: 0.65, effects: 0.85, master: 1 }
    };
  }

  function object(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function identifier(value) {
    if (typeof value !== 'string' && !Number.isSafeInteger(value)) return null;
    const name = String(value).trim();
    if (!name || name.length > 96 || protectedNames.has(name)) return null;
    if (Array.from(name).some(char => char.charCodeAt(0) < 32)) return null;
    return name;
  }

  function count(value) {
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  }

  function audioSettings(current, patch) {
    const next = { ...current };
    if (typeof patch === 'boolean') next.muted = !patch;
    if (!object(patch)) return next;
    if (typeof patch.muted === 'boolean') next.muted = patch.muted;
    for (const channel of ['music', 'effects', 'master']) {
      if (Number.isFinite(patch[channel])) {
        next[channel] = Math.min(1, Math.max(0, patch[channel]));
      }
    }
    return next;
  }

  function bestGrade(state, id, value) {
    if (typeof value !== 'string') return;
    const grade = value.trim().toUpperCase();
    if (ranks.indexOf(grade) > ranks.indexOf(state.grades[id])) {
      state.grades[id] = grade;
    }
  }

  function award(state, id, input) {
    if (input == null) return;
    const existing = new Set(state.medals[id] ?? []);
    const values = Array.isArray(input) ? input :
      object(input) ? Object.keys(input).filter(name => input[name] === true) : [input];
    for (const value of values) {
      const name = identifier(value);
      if (name) existing.add(name);
    }
    if (existing.size > 128) throw new RangeError('too-many-medals');
    if (existing.size) state.medals[id] = Array.from(existing).sort();
  }

  function court(state, id, data, record = false) {
    const entry = object(data) ? data : { completed: data === true };
    const old = state.courts[id] ?? {
      unlocked: false, completed: false, attempts: 0, wins: 0,
      bestTime: null, bestScore: null, wings: []
    };
    const won = entry.completed === true || entry.success === true;
    const completed = old.completed || won;
    const wins = record ? old.wins + Number(won) : Math.max(old.wins, count(entry.wins));
    const attempts = record ? old.attempts + 1 : Math.max(old.attempts, count(entry.attempts));
    const wings = new Set(old.wings);
    if (Array.isArray(entry.wings)) {
      for (const wing of entry.wings) {
        const name = identifier(wing);
        if (name) wings.add(name);
      }
    }
    if (wings.size > 256) throw new RangeError('too-many-wings');
    const seconds = entry.bestTime ?? entry.time;
    const score = entry.bestScore ?? entry.score;
    let bestTime = old.bestTime;
    let bestScore = old.bestScore;
    if (!record || won) {
      if (Number.isFinite(seconds) && seconds >= 0) {
        bestTime = Math.min(bestTime ?? Infinity, seconds);
      }
      if (Number.isFinite(score)) bestScore = Math.max(bestScore ?? -Infinity, score);
      bestGrade(state, id, entry.grade);
      award(state, id, entry.medals);
    }
    state.courts[id] = {
      unlocked: old.unlocked || completed || record || entry.unlocked === true,
      completed, attempts: Math.max(attempts, wins), wins,
      bestTime, bestScore, wings: Array.from(wings)
    };
  }

  function merge(state, data) {
    if (!object(data)) throw new TypeError('invalid-campaign');
    if (data.version != null && ![1, version].includes(data.version)) {
      throw new Error('unsupported-version');
    }
    if (Array.isArray(data.courts)) {
      data.courts.forEach((item, index) => {
        const id = identifier(object(item) ? item.id ?? index :
          typeof item === 'boolean' ? index : item);
        if (id) court(state, id, object(item) || typeof item === 'boolean' ? item : true);
      });
    } else if (object(data.courts)) {
      for (const [name, value] of Object.entries(data.courts)) {
        const id = identifier(name);
        if (id) court(state, id, value);
      }
    }
    for (const [field, update] of [['grades', bestGrade], ['medals', award]]) {
      if (!object(data[field]) && !Array.isArray(data[field])) continue;
      for (const [name, value] of Object.entries(data[field])) {
        const id = identifier(name);
        if (id) update(state, id, value);
      }
    }
    state.currentCourt = identifier(data.currentCourt) ?? state.currentCourt;
    state.audio = audioSettings(state.audio, data.audio ?? data.sound);
    return state;
  }

  function decode(raw) {
    if (typeof raw !== 'string' || raw.length > limit) throw new Error('invalid-size');
    const parsed = JSON.parse(raw);
    if (!object(parsed)) throw new Error('invalid-save');
    if (parsed.version > version) throw new Error('unsupported-version');
    if (!object(parsed.courts) && !Array.isArray(parsed.courts)) throw new Error('missing-courts');
    const state = merge(blank(), parsed);
    state.revision = count(parsed.revision);
    state.updatedAt = count(parsed.updatedAt);
    return state;
  }

  function read() {
    let corrupt = false;
    for (const name of [key, backup]) {
      const raw = storage.getItem(name);
      if (raw == null) continue;
      try {
        const decoded = decode(raw);
        source = raw;
        recovered = name === backup;
        persisted = true;
        return decoded;
      } catch (failure) {
        if (failure.message === 'unsupported-version') throw failure;
        corrupt = true;
      }
    }
    if (corrupt) throw new Error('corrupt-save');
    return blank();
  }

  function result(state, reason = null, extra = {}) {
    return {
      ...state, ok: !reason, persisted, recovered,
      error: reason, ...extra
    };
  }

  function describe(failure) {
    if (failure?.name === 'QuotaExceededError') return 'storage-full';
    if (failure?.name === 'SecurityError') return 'storage-denied';
    if (failure instanceof SyntaxError) return 'invalid-json';
    return failure?.message || 'storage-unavailable';
  }

  let current = blank();
  try {
    storage = options.storage ?? globalThis.localStorage;
    if (!storage) throw new Error('storage-unavailable');
    current = read();
  } catch (failure) {
    error = describe(failure);
  }

  if (action === 'load') return result(current, error);
  if (action === 'export') return result(current, error, { json: JSON.stringify(current) });
  if (error && action !== 'reset' && action !== 'import') return result(current, error);
  if (!storage) return result(current, error ?? 'storage-unavailable');
  if (options.expectedRevision != null && options.expectedRevision !== current.revision) {
    return result(current, 'revision-conflict');
  }

  let next;
  try {
    next = merge(blank(), current);
    switch (action) {
      case 'save':
        merge(next, options.progress ?? options);
        break;
      case 'record': {
        const id = identifier(options.courtId ?? options.id ?? options.court);
        if (!id) return result(current, 'missing-court');
        court(next, id, options, true);
        const unlock = identifier(options.nextCourt);
        if (unlock && (options.completed === true || options.success === true)) {
          court(next, unlock, { unlocked: true });
        }
        next.currentCourt = id;
        break;
      }
      case 'audio':
        next.audio = audioSettings(next.audio, options.audio ?? options);
        break;
      case 'import':
        next = decode(typeof payload === 'string' ? payload : options.json);
        break;
      case 'reset':
        next = blank();
        break;
      default:
        return result(current, 'unknown-action');
    }
    next.revision = current.revision + 1;
    next.updatedAt = Date.now();
    const encoded = JSON.stringify(next);
    if (encoded.length > limit) return result(current, 'save-too-large');
    if (action === 'reset') storage.removeItem(backup);
    else if (source && !recovered) storage.setItem(backup, source);
    storage.setItem(key, encoded);
    persisted = true;
    return result(next);
  } catch (failure) {
    return result(current, describe(failure));
  }
}
