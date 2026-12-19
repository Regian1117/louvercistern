export function selectWardenBarkAndMemory(warden, trigger, state) {
  // Supply state.time in seconds or event.dt when there is no world clock.
  // A null trigger advances memory without speaking. Positions are copied
  // from evidence only: a lost guard never learns the player's new position.
  const event = typeof trigger === 'string' ? { type: trigger } : trigger ?? {};
  const type = event.type ?? 'tick';
  const spec = warden.spec ?? getWardenArchetypeSpec(warden.kind);
  const tuning = spec.alert;
  const finite = Number.isFinite;
  const clamp = value => Math.min(1, Math.max(0, value));
  const previous = warden.memory;
  const last = previous?.time ?? (finite(state.time) ? state.time : 0);
  const elapsed = event.dt ?? state.dt ?? 0;
  const now = finite(state.time) ? Math.max(last, state.time)
    : last + (finite(elapsed) ? Math.max(0, elapsed) : 0);
  const memory = previous ?? {
    time: last,
    alert: clamp(finite(warden.alert) ? warden.alert : 0),
    confidence: 0,
    position: null,
    source: null,
    holdUntil: last,
    forgetAt: last,
    speakAt: last,
    lastLine: null,
    lastTrigger: null,
    lastSpoken: null,
    sequence: 0,
    repeats: 0,
    lastEvidenceAt: null,
    lastEventId: null,
  };
  const quiet = Math.max(0, now - Math.max(memory.time, memory.holdUntil));
  memory.alert = clamp(memory.alert - quiet * tuning.decay);
  const remaining = Math.max(0, memory.forgetAt - memory.time);
  if (remaining > 0 && now < memory.forgetAt) {
    memory.confidence *= (memory.forgetAt - now) / remaining;
  } else {
    memory.position = null;
    memory.source = null;
    memory.confidence = 0;
  }
  memory.time = now;

  // First reports, repeated evidence, and reports during an active hunt
  // use separate pools. The last two entries are for the two constructs.
  const pools = {
    noise: {
      first: [
        'Hold the chain. I heard a heel on stone.',
        'Who’s walking below the grating?',
        'Quiet a moment. Let the echo come back.',
        'That came from beyond the rail.',
      ],
      repeat: [
        'There. Two steps this time.',
        'Same scrape again. Bring the light.',
        'Someone’s keeping pace with us.',
      ],
      hunt: [
        'Cut the lanterns. Listen for the next step.',
        'I have a sound. Hold the crossing.',
        'They’ve started moving again.',
      ],
      hound: ['A low growl rises.', 'Two short snorts.'],
      owl: ['A brass ear clicks.', 'The listening spring ticks twice.'],
      gain: 0.24, certainty: 0.42, duration: 0.65, cooldown: 2.4,
    },
    glimpse: {
      first: [
        'Something crossed the lamp.',
        'Show your hands above the rail.',
        'A shadow just went under the arch.',
        'Who’s there in the half light?',
      ],
      repeat: [
        'There’s that coat again.',
        'Keep moving. I can see the hem.',
        'Same height as before. Watch the gaps.',
      ],
      hunt: [
        'A flash of cloth. Close the side gate.',
        'Nearly had them in the light.',
        'They’re slipping between the beams.',
      ],
      hound: ['Ears prick. A soft whine.', 'A questioning yip.'],
      owl: ['The lens ratchets inward.', 'A thin note trembles.'],
      gain: 0.38, certainty: 0.66, duration: 0.85, cooldown: 1.8,
    },
    spotted: {
      first: [
        'Intruder on the walk! Lock the gates!',
        'Stop there! Hands clear of the wheel!',
        'Ring the red bell! I have them!',
        'You in the passage! Stand fast!',
      ],
      repeat: [
        'Back in the light, are we?',
        'I see you again! Stay where you are!',
        'No farther! Step away from the edge!',
      ],
      hunt: [
        'In sight! Take the other end!',
        'On my mark! Close in!',
        'I’ve got them! Cover the ladder!',
      ],
      hound: ['A sharp bay carries over the pool.', 'Three urgent barks.'],
      owl: ['A clear alarm rings out.', 'The warning reed shrieks.'],
      gain: 1, certainty: 1, duration: 1, cooldown: 1.35,
    },
    lost: {
      first: [
        'Lost them at the turn.',
        'Light over here. I’ve lost the trail.',
        'They slipped out of sight.',
        'Hold the way out. I’ll check the recess.',
      ],
      repeat: [
        'Slipped away twice. Check overhead.',
        'Again? Look behind the shutters.',
        'Leave a lamp where they vanished.',
      ],
      hunt: [
        'Eyes off target. Keep the gates shut.',
        'Spread out from the last sighting.',
        'Nobody leaves until we count the boats.',
      ],
      hound: ['A frustrated whimper.', 'Quick sniffs, then silence.'],
      owl: ['The focus gear skips.', 'A hollow falling note.'],
      gain: 0, certainty: 0, duration: 0, cooldown: 2.1,
    },
    splash: {
      first: [
        'Who broke the surface?',
        'Ripples under the footbridge.',
        'That was a heavy drop. Check the bank.',
        'Mind the water. Something went in.',
      ],
      repeat: [
        'Another splash. Follow the wake.',
        'Those ripples are moving upstream.',
        'Someone’s wading between the posts.',
      ],
      hunt: [
        'Watch for a head above the water!',
        'Take the far bank! I’ll stay here!',
        'Keep the landing clear. They’ll need air.',
      ],
      hound: ['A bark breaks into a sneeze.', 'A wet, uncertain snuffle.'],
      owl: ['The iris hums.', 'A droplet hisses on hot glass.'],
      gain: 0.31, certainty: 0.56, duration: 0.78, cooldown: 2,
    },
    chime: {
      first: [
        'Who pulled the blue cord?',
        'Odd hour for a sounding.',
        'One stroke. Which station called?',
        'I’ll see who needs the bell.',
      ],
      repeat: [
        'That bell again. Check the rope.',
        'Someone’s playing with the clapper.',
        'Leave the cord alone down there!',
      ],
      hunt: [
        'Let it ring. Watch the doors.',
        'The bell can wait. Hold formation.',
        'Keep your eyes on the crossing.',
      ],
      hound: ['A high answering howl.', 'One startled yap.'],
      owl: ['The tuning fork answers.', 'Two glass notes converge.'],
      gain: 0.18, certainty: 0.36, duration: 0.5, cooldown: 2.6,
    },
    crank: {
      first: [
        'The gauge has moved a tooth.',
        'Who left this pawl loose?',
        'Fresh grease on the wheel. Check the lock.',
        'The gate’s off its mark.',
      ],
      repeat: [
        'I set this myself a moment ago.',
        'Someone keeps lifting the catch.',
        'Put a watch on this housing.',
      ],
      hunt: [
        'Guard the handles! They want the gate open!',
        'Get an engineer to the wheel!',
        'Cover me while I seat the pin!',
      ],
      hound: ['A growl at the turning teeth.', 'Claws scrape the casing.'],
      owl: ['A relay snaps shut.', 'The gate reed buzzes.'],
      gain: 0.46, certainty: 0.74, duration: 1, cooldown: 2.3,
    },
    clear: {
      first: [
        'All quiet. Back to the marks.',
        'Leave one lamp burning here.',
        'Resume the count from the upper gate.',
        'Nothing moving. Take your posts.',
      ],
      repeat: [
        'Still quiet on this side.',
        'Second pass clear. Stand down.',
        'Just the pipes settling again.',
      ],
      hunt: [
        'This stretch is clear. Keep looking.',
        'No trace here. Try the next arch.',
        'Move the search along the bank.',
      ],
      hound: ['A long exhale.', 'A soft huff.'],
      owl: ['The spring unwinds.', 'A latch settles into place.'],
      gain: 0, certainty: 0, duration: 0, cooldown: 4,
    },
  };

  const entry = Object.hasOwn(pools, type) ? pools[type] : null;
  const duplicate = event.id != null && event.id === memory.lastEventId;
  let line = null;
  const hunting = memory.alert >= tuning.alarm;
  if (entry && !duplicate) {
    const recent = memory.lastEvidenceAt != null && now - memory.lastEvidenceAt < tuning.memory;
    const repeated = recent && type === memory.lastTrigger;
    memory.repeats = repeated ? memory.repeats + 1 : 0;
    memory.lastTrigger = type;
    memory.lastEvidenceAt = now;
    memory.lastEventId = event.id ?? null;
    const strength = finite(event.strength) ? clamp(event.strength) : 1;
    const dismissed = hunting && type === 'chime';
    if (entry.gain && strength > 0 && !dismissed) {
      memory.alert = clamp(memory.alert + entry.gain * strength);
      memory.holdUntil = Math.max(memory.holdUntil, now + tuning.hold * strength);
      const point = event.position ?? (finite(event.x) ? event : type === 'spotted' ? state.player : null);
      const certainty = entry.certainty * strength;
      if (finite(point?.x) && finite(point.y) && certainty >= memory.confidence) {
        memory.position = { x: point.x, y: point.y };
        memory.source = type;
        memory.confidence = certainty;
        memory.forgetAt = now + tuning.memory * entry.duration;
      }
    }
    if (type === 'clear' && !hunting) {
      memory.holdUntil = now;
      memory.alert = Math.min(memory.alert, tuning.suspicious * 0.5);
      memory.position = null;
      memory.confidence = 0;
      memory.source = null;
      memory.forgetAt = now;
    }
    const urgent = type === 'spotted' && memory.lastSpoken !== type;
    if (strength > 0 && (urgent || now >= memory.speakAt) && !warden.muted) {
      const pool = spec.kind === 'scent-hound' ? entry.hound
        : spec.kind === 'glass-owl' ? entry.owl
        : repeated ? entry.repeat : hunting ? entry.hunt : entry.first;
      const seed = [state.seed ?? 0, warden.id ?? spec.kind, type, memory.sequence].join('/');
      let hash = 2166136261;
      for (const c of seed) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
      let index = (hash >>> 0) % pool.length;
      if (pool[index] === memory.lastLine) index = (index + 1) % pool.length;
      line = pool[index];
      memory.lastLine = line;
      memory.lastSpoken = type;
      memory.sequence++;
      memory.speakAt = now + entry.cooldown;
    }
  }
  memory.mode = memory.alert >= tuning.alarm ? 'alarm'
    : memory.alert >= tuning.suspicious ? 'investigate'
    : memory.position ? 'search' : 'patrol';
  warden.alert = memory.alert;
  warden.memory = memory;
  return { bark: line, memory, trigger: type, mode: memory.mode };
}

import { getWardenArchetypeSpec } from './warden-archetypes-dossier.js';
