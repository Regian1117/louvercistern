export function triggerStealthTensionOrVictorySting(bus, kind) {
  // Accept an AudioContext, a destination AudioNode or a mixer with a
  // dedicated stings input. Unlocking audio stays with the gesture handler.
  const ctx = bus?.ctx ?? bus?.context ?? bus?.audioContext ?? bus;
  if (!ctx?.createGain || ctx.state === 'closed') return null;
  const candidates = [
    bus.stings, bus.sfx, bus.input, bus.masterGain, bus.master,
    bus.output, bus, ctx.destination,
  ];
  const destination = candidates.find(node =>
    node?.context === ctx && typeof node.connect === 'function'
  ) ?? ctx.destination;
  const key = String(kind ?? '').toLowerCase().replace(/[^a-z]/g, '');
  const names = {
    wary: 'wary', search: 'search', alarm: 'alarm',
    nearmiss: 'nearMiss', seal: 'seal', relic: 'relic',
    grades: 'victory', gradesvictory: 'victory',
    victorys: 'victory', srank: 'victory', victory: 'victory',
  };
  if (!Object.prototype.hasOwnProperty.call(names, key)) return null;
  if (bus.muted === true) return null;

  const cue = names[key];
  const start = ctx.currentTime + .008;
  const floor = .00001;
  const mix = ctx.createGain();
  const voices = new Set();
  const nodes = new Set([mix]);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const pitch = midi => 440 * Math.pow(2, (midi - 69) / 12);
  const level = Number.isFinite(bus.stingVolume) ? clamp(bus.stingVolume, 0, 1) : 1;
  const volume = level * (cue === 'alarm' ? .52 : .64);
  let end = start;
  let cancelled = false;
  mix.gain.setValueAtTime(volume, ctx.currentTime);
  mix.connect(destination);

  function track(node) {
    nodes.add(node);
    return node;
  }

  function release() {
    for (const node of nodes) node.disconnect();
    nodes.clear();
    voices.clear();
  }

  // All scheduling uses the audio clock, including the tails. The last
  // ended event owns cleanup even when a cue is interrupted mid-attack.
  function schedule(source, at, duration) {
    const until = at + duration + .012;
    end = Math.max(end, until);
    voices.add(source);
    source.onended = () => {
      source.onended = null;
      voices.delete(source);
      source.disconnect();
      if (!voices.size) release();
    };
    source.start(at);
    source.stop(until);
  }

  function contour(at, attack, duration, amplitude, pan) {
    const gain = track(ctx.createGain());
    const peak = at + Math.min(attack, duration * .45);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(amplitude, peak);
    gain.gain.exponentialRampToValueAtTime(floor, at + duration);
    gain.gain.linearRampToValueAtTime(0, at + duration + .008);
    if (pan && ctx.createStereoPanner) {
      const stereo = track(ctx.createStereoPanner());
      stereo.pan.setValueAtTime(clamp(pan, -1, 1), at);
      gain.connect(stereo);
      stereo.connect(mix);
    } else {
      gain.connect(mix);
    }
    return gain;
  }

  function tone(time, hz, duration, amplitude, options = {}) {
    const {
      type = 'sine', attack = .006, to = hz,
      glide = .7, pan = 0, cutoff = 0,
    } = options;
    const at = start + time;
    const osc = track(ctx.createOscillator());
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    if (to !== hz) {
      osc.frequency.exponentialRampToValueAtTime(to, at + duration * glide);
    }
    const envelope = contour(at, attack, duration, amplitude, pan);
    if (cutoff) {
      const filter = track(ctx.createBiquadFilter());
      filter.type = 'lowpass';
      filter.Q.value = .62;
      filter.frequency.setValueAtTime(cutoff, at);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(100, cutoff * .28), at + duration
      );
      osc.connect(filter);
      filter.connect(envelope);
    } else {
      osc.connect(envelope);
    }
    schedule(osc, at, duration);
  }

  // Short, seeded bursts keep the shape of a warning recognizable across
  // replays without consuming the random stream used by simulation.
  function brush(time, duration, from, to, amplitude, pan, attack = .004) {
    const at = start + time;
    const frames = Math.ceil(ctx.sampleRate * (duration + .02));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    let seed = 731 + Math.floor(1000 * time);
    for (let i = 0; i < frames; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[i] = seed / 2147483648 - 1;
    }
    const source = track(ctx.createBufferSource());
    source.buffer = buffer;
    const band = track(ctx.createBiquadFilter());
    band.type = 'bandpass';
    band.Q.value = 1.15;
    band.frequency.setValueAtTime(from, at);
    band.frequency.exponentialRampToValueAtTime(to, at + duration * .86);
    source.connect(band);
    band.connect(contour(at, attack, duration, amplitude, pan));
    schedule(source, at, duration);
  }

  function bell(time, note, duration, amplitude, pan) {
    const hz = pitch(note);
    tone(time, hz, duration, amplitude, { pan, attack: .009 });
    tone(time, hz * 2.012, duration * .52, amplitude * .32, {
      pan: -pan, to: hz * 2, attack: .003,
    });
    tone(time, hz * 3.96, duration * .21, amplitude * .105, {
      pan, attack: .002,
    });
  }

  function pulse(time, hz, amplitude) {
    tone(time, hz * 1.55, .31, amplitude, {
      type: 'triangle', to: hz, glide: .23, cutoff: 680,
    });
    tone(time + .009, hz, .4, amplitude * .48, { to: hz * .94 });
    brush(time, .095, 1250, 210, amplitude * .55, 0);
  }

  function wary() {
    // A single inhalation and a rising semitone leave the rhythm open.
    brush(0, .32, 620, 2500, .105, -.12, .07);
    tone(.02, 196, .46, .16, {
      type: 'triangle', to: 207.65, attack: .048, pan: -.09,
    });
    tone(.11, 392, .32, .068, { to: 415.3, pan: .09 });
    tone(.16, 831, .22, .029, { to: 824, pan: .14 });
  }

  function search() {
    // The second pair closes faster, like a footfall on the return pass.
    pulse(0, 98, .23);
    pulse(.32, 104, .19);
    pulse(.52, 98, .15);
    tone(.035, 294, .55, .11, {
      type: 'triangle', to: 311, attack: .02, pan: -.22,
    });
    tone(.32, 415, .51, .093, {
      type: 'triangle', to: 392, attack: .016, pan: .22,
    });
    brush(.43, .43, 2300, 480, .12, .12, .06);
  }

  function alarm() {
    pulse(0, 73.42, .34);
    pulse(.27, 73.42, .28);
    pulse(.54, 65.41, .26);
    for (const offset of [0, .27, .54]) {
      tone(offset, 293.66, .38, .17, {
        type: 'sawtooth', cutoff: 1950, to: 440, glide: .37, pan: -.14,
      });
      tone(offset + .012, 311.13, .4, .12, {
        type: 'triangle', to: 466.16, glide: .38, pan: .14,
      });
      brush(offset, .15, 3700, 1100, .12, 0);
    }
    tone(.77, 146.83, .62, .16, { to: 110, attack: .03 });
  }

  function nearMiss() {
    brush(0, .43, 4200, 340, .19, -.34, .036);
    brush(.07, .49, 2700, 240, .15, .34, .052);
    tone(.018, 622.25, .37, .067, { to: 293.66, pan: -.18 });
    tone(.079, 311.13, .49, .094, { to: 220, pan: .18 });
    tone(.19, 110, .65, .12, { attack: .075, to: 98 });
  }

  function seal() {
    brush(0, .085, 3100, 940, .17, 0);
    tone(0, 185, .17, .19, { to: 110, type: 'triangle' });
    bell(.035, 74, .52, .135, -.13);
    bell(.135, 81, .87, .125, .13);
    tone(.14, 220, .63, .082, { attack: .021 });
  }

  function relic() {
    brush(0, .44, 850, 4800, .09, .21, .11);
    bell(.025, 69, .91, .16, -.2);
    bell(.14, 76, .96, .14, .14);
    bell(.255, 83, 1.12, .115, -.09);
    bell(.39, 88, 1.31, .08, .22);
    tone(.27, 164.81, 1.16, .117, { attack: .064 });
    tone(.43, 329.63, .97, .066, { attack: .08, to: 330.1 });
  }

  function victory() {
    // Resolve the warning's D pedal into a broad D major sixth.
    pulse(0, 73.42, .23);
    bell(.01, 62, .76, .19, -.18);
    bell(.16, 69, .8, .165, .18);
    bell(.31, 74, .94, .15, -.24);
    bell(.46, 78, 1.04, .135, .24);
    bell(.61, 81, 1.21, .12, -.11);
    bell(.76, 83, 1.38, .11, .13);
    brush(.76, .66, 900, 5400, .11, 0, .18);
    pulse(1.06, 73.42, .23);
    bell(1.06, 86, 1.9, .155, .04);
    bell(1.095, 81, 1.55, .09, -.29);
    bell(1.13, 78, 1.46, .088, .29);
    tone(1.06, pitch(50), 2.1, .17, { type: 'triangle', attack: .025 });
    tone(1.08, pitch(57), 1.85, .115, { attack: .055, pan: -.17 });
    tone(1.1, pitch(59), 1.62, .074, { attack: .07, pan: .17 });
  }

  function stop() {
    if (cancelled || !voices.size) return;
    cancelled = true;
    const now = ctx.currentTime;
    mix.gain.cancelScheduledValues(now);
    mix.gain.setValueAtTime(volume, now);
    mix.gain.linearRampToValueAtTime(0, now + .025);
    for (const source of voices) source.stop(now + .03);
  }

  try {
    const play = { wary, search, alarm, nearMiss, seal, relic, victory };
    play[cue]();
  } catch (error) {
    stop();
    release();
    throw error;
  }
  return { kind: cue, start, end, duration: end - start, stop };
}
