export function renderGlasshouseRainAndWindVoice(bus, weather, intensity) {
  // Accept a destination AudioNode, an AudioContext or a mixer strip.
  // The caller owns the context and resumes it after a user gesture.
  const context = bus?.context ?? bus?.ctx ?? bus;
  const destination = typeof bus?.connect === 'function'
    ? bus
    : bus?.input ?? bus?.output ?? context?.destination;
  if (!context?.createGain || !destination) {
    throw new TypeError('Glasshouse ambience requires a Web Audio destination');
  }

  const names = ['clear', 'mist', 'rain', 'storm'];
  const defaults = [
    { rain: 0, wind: .15, drip: .12 },
    { rain: 0, wind: .21, drip: .32 },
    { rain: .62, wind: .42, drip: .66 },
    { rain: .91, wind: .82, drip: .93 },
  ];
  const pitches = {
    dawn: [73.416, 110, 146.832, 184.997],
    day: [82.407, 123.471, 164.814, 246.942],
    night: [55, 82.407, 110, 130.813],
  };
  const shifts = Object.keys(pitches);
  function clamp(value, fallback) {
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
  }
  function describe(value) {
    const key = value?.weather ?? value?.weatherIndex ?? value;
    const index = typeof key === 'number' ? key : names.indexOf(String(key).toLowerCase());
    const base = defaults[index] ?? defaults[0];
    const levels = value?.storm ?? value;
    const shift = value?.shift ?? value?.shiftIndex ?? bus?.shift ?? 'dawn';
    return {
      rain: clamp(levels?.rain, base.rain),
      wind: clamp(levels?.wind, base.wind),
      drip: clamp(levels?.drip, base.drip),
      shift: shifts.includes(shift) ? shift : shifts[shift] ?? 'dawn',
    };
  }

  let profile = describe(weather);
  let volume = clamp(intensity, 1);
  let stopped = false;
  const nodes = [];
  const sources = [];
  const rate = context.sampleRate;
  function track(node) {
    nodes.push(node);
    return node;
  }
  function gain(level, output) {
    const node = track(context.createGain());
    node.gain.value = level;
    node.connect(output);
    return node;
  }
  function pan(position, output) {
    if (!context.createStereoPanner) return output;
    const node = track(context.createStereoPanner());
    node.pan.value = position;
    node.connect(output);
    return node;
  }
  function filter(type, frequency, resonance, output) {
    const node = track(context.createBiquadFilter());
    node.type = type;
    node.frequency.value = Math.min(rate * .44, frequency);
    node.Q.value = resonance;
    node.connect(output);
    return node;
  }
  function oscillator(frequency, output) {
    const node = track(context.createOscillator());
    node.type = 'sine';
    node.frequency.value = frequency;
    node.connect(output);
    sources.push(node);
    return node;
  }
  function modulate(parameter, hz, depth) {
    oscillator(hz, gain(depth, parameter));
  }
  function loop(buffer, speed, output) {
    const node = track(context.createBufferSource());
    node.buffer = buffer;
    node.loop = true;
    node.playbackRate.value = speed;
    node.connect(output);
    sources.push(node);
    return node;
  }
  function approach(parameter, target, seconds) {
    parameter.setTargetAtTime(target, context.currentTime, seconds);
  }

  // Local random stream keeps all audio work independent of gameplay RNG.
  let seed = 0x731c5e09;
  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }
  function texture(seconds, brown) {
    const buffer = context.createBuffer(1, Math.ceil(seconds * rate), rate);
    const samples = buffer.getChannelData(0);
    const edge = Math.round(rate * .024);
    const pole = Math.exp(-2 * Math.PI * 85 / rate);
    const scale = Math.sqrt(1 - pole * pole);
    let last = 0;
    for (let i = 0; i < samples.length; i++) {
      const white = random() * 2 - 1;
      last = pole * last + scale * white;
      const fade = Math.min(1, i / edge, (samples.length - i - 1) / edge);
      samples[i] = fade * (brown ? last * .48 : white);
    }
    return buffer;
  }

  // A falling bead excites a short rising bubble tone followed by a
  // quieter, lower reflection from the basin. Wrap tails across the seam.
  function drops(seconds, count, basePitch) {
    const buffer = context.createBuffer(1, Math.round(seconds * rate), rate);
    const data = buffer.getChannelData(0);
    const tau = 2 * Math.PI;
    for (let n = 0; n < count; n++) {
      const start = Math.floor((n + random() * .93) * data.length / count);
      const pitch = basePitch * (.72 + random() * .65);
      const amplitude = .12 + random() * .34;
      const decay = .027 + random() * .051;
      const echo = Math.round(rate * (.045 + random() * .06));
      let phase = 0;
      for (let i = 0; i < rate * decay * 7; i++) {
        const t = i / rate;
        const attack = 1 - Math.exp(-t * 880);
        const envelope = amplitude * attack * Math.exp(-t / decay);
        phase += tau * pitch * (1 - .34 * Math.exp(-t * 92)) / rate;
        const splash = (random() * 2 - 1) * Math.exp(-t * 180);
        const body = Math.sin(phase) + .18 * Math.sin(phase * 2.04);
        data[(start + i) % data.length] += envelope * (body + splash);
        data[(start + echo + i) % data.length] += envelope * .24 * Math.sin(phase * .81);
      }
    }
    return buffer;
  }

  const master = gain(0, destination);
  const floor = filter('highpass', 36, .62, master);
  const rain = gain(0, floor);
  const wind = gain(0, floor);
  const drip = gain(0, floor);
  const drone = gain(0, floor);
  const roofFilters = [];
  const gustFilters = [];
  const voices = [];
  const extraDrops = gain(0, drip);

  // Different lengths and rates keep the two panes from moving in unison.
  for (const side of [-1, 1]) {
    const left = side < 0;
    const pane = pan(side * .64, rain);
    const roof = filter('lowpass', 5200, .56, pane);
    const hiss = filter('highpass', left ? 870 : 1060, .51, roof);
    const streaks = gain(.74, hiss);
    modulate(streaks.gain, left ? .19 : .23, .11);
    modulate(streaks.gain, left ? .51 : .43, .045);
    loop(texture(left ? 3.79 : 4.31, false), 1, streaks);
    roofFilters.push(roof);

    const vent = pan(side * .43, wind);
    const gust = filter('bandpass', 310, .83, vent);
    const breath = gain(.72, gust);
    modulate(breath.gain, left ? .071 : .083, .24);
    modulate(breath.gain, left ? .153 : .127, .13);
    modulate(gust.frequency, left ? .093 : .067, 76);
    const air = loop(texture(left ? 5.17 : 6.23, true), .92, breath);
    modulate(air.playbackRate, left ? .041 : .053, .07);
    gustFilters.push(gust);

    const gutter = pan(side * .77, drip);
    loop(drops(left ? 13.7 : 17.3, left ? 6 : 8, left ? 840 : 1130), 1, gutter);
    const beads = pan(side * .31, extraDrops);
    loop(drops(left ? 7.19 : 8.67, left ? 16 : 21, left ? 1520 : 1260), 1, beads);
  }

  // A narrow resonance suggests air passing through the brass frame.
  const frame = filter('bandpass', 680, 4.2, gain(.21, wind));
  modulate(frame.frequency, .048, 112);
  loop(texture(2.71, false), .78, frame);

  const levels = [.58, .27, .15, .085];
  pitches[profile.shift].forEach((frequency, index) => {
    const position = [-.08, .14, -.36, .4][index];
    const partial = gain(levels[index], pan(position, drone));
    const tone = oscillator(frequency, partial);
    modulate(partial.gain, .032 + index * .013, levels[index] * .21);
    modulate(tone.detune, .057 + index * .009, 2 + index);
    voices.push(tone);
  });

  function mix() {
    const { rain: wet, wind: air, drip: beads, shift } = profile;
    approach(master.gain, volume * .62, .16);
    approach(rain.gain, .19 * wet, .42);
    approach(wind.gain, .31 * air, .65);
    approach(drip.gain, .23 * Math.sqrt(beads), .29);
    approach(extraDrops.gain, wet * .74, .36);
    approach(drone.gain, shift === 'night' ? .049 : .033, .81);
    for (const roof of roofFilters) {
      approach(roof.frequency, Math.min(rate * .42, 3100 + wet * 4400), .52);
    }
    for (const gust of gustFilters) {
      approach(gust.frequency, 186 + air * 340, .79);
    }
    voices.forEach((voice, i) => {
      approach(voice.frequency, pitches[shift][i], 1.12);
    });
  }
  const start = context.currentTime;
  for (const source of sources) source.start(start);
  mix();

  function setWeather(next, level = volume) {
    if (stopped) return;
    profile = describe(next);
    volume = clamp(level, volume);
    mix();
  }
  function setIntensity(level) {
    if (stopped) return;
    volume = clamp(level, volume);
    approach(master.gain, volume * .62, .09);
  }
  function stop(fadeSeconds = .35) {
    if (stopped) return;
    stopped = true;
    const now = context.currentTime;
    const fade = Number.isFinite(fadeSeconds) ? Math.max(.005, fadeSeconds) : .35;
    const level = master.gain;
    if (level.cancelAndHoldAtTime) level.cancelAndHoldAtTime(now);
    else {
      const current = level.value;
      level.cancelScheduledValues(now);
      level.setValueAtTime(current, now);
    }
    level.linearRampToValueAtTime(0, now + fade);
    sources[0].onended = () => {
      for (const node of nodes) node.disconnect();
      nodes.length = sources.length = voices.length = 0;
      roofFilters.length = gustFilters.length = 0;
    };
    for (const source of sources) source.stop(now + fade + .02);
  }
  return { output: master, setWeather, setIntensity, stop, dispose: stop };
}
