export function runCisternSubsystemBridge(state, dt) {
  const world = state && typeof state === "object" ? state : {};
  const room = world.court ?? world.blueprint?.court ?? world.room ?? {};
  const player = world.player ?? world.thief;
  const seconds = Number.isFinite(dt) ? Math.max(0, dt) : 0;
  const ticking = seconds > 0 && !world.paused && !world.completed && !world.failed;
  const delta = ticking ? seconds : 0;
  const faults = [];
  const calls = {};
  const skipped = [];
  const time = finite(world.elapsed ?? world.time, 0);
  const audio = world.audio ?? world.sound;
  const context = audio?.context ?? audio?.ctx ?? world.audioContext ?? audio;
  const audible = Boolean(context && typeof context.createGain === "function"
    && context.state !== "closed" && context.state !== "suspended"
    && !world.muted && !audio?.muted && audio?.enabled !== false);

  function finite(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  function list(...values) {
    return values.find(Array.isArray) ?? [];
  }

  function invoke(key, fn, ...args) {
    calls[key] = (calls[key] ?? 0) + 1;
    try {
      return fn(...args);
    } catch (error) {
      faults.push({ subsystem: key, message: String(error?.message ?? error).slice(0, 180) });
      return null;
    }
  }

  // Avoid retaining live entities, audio graphs and cyclic references in replays.
  function snapshot(value, depth = 0, ancestors = new Set()) {
    if (value == null) return null;
    if (typeof value === "number") return finite(value, null);
    if (typeof value === "boolean" || typeof value === "string") return value;
    if (typeof value !== "object" || depth >= 5 || ancestors.has(value)) return null;
    const prototype = Object.getPrototypeOf(value);
    if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) return null;
    ancestors.add(value);
    const output = Array.isArray(value) ? [] : {};
    for (const key of Object.keys(value).slice(0, 128)) {
      if (["__proto__", "state", "world", "context", "ctx", "audio", "canvas"].includes(key)) continue;
      const field = Object.getOwnPropertyDescriptor(value, key);
      if (!field || !("value" in field) || typeof field.value === "function") continue;
      output[key] = snapshot(field.value, depth + 1, ancestors);
    }
    ancestors.delete(value);
    return output;
  }

  const guards = list(world.wardens, world.guards);
  const hounds = list(world.hounds, world.scentHounds);
  const owls = list(world.owls, world.turrets);
  const levers = list(world.louvers, world.gears);
  const valves = list(world.valves, world.steamValves);
  const input = world.input ?? {};
  const before = level();
  const actors = { guards: [], hounds: [], owls: [] };
  const environment = { louvers: [], steam: [], sound: null, heist: null };
  const feedback = { bed: null, sting: null, sources: [] };
  let gadget = null;
  let snap = null;
  let alarm = null;
  let advice = null;
  let grade = null;

  function level() {
    return finite(world.alarm?.level ?? world.alarmLevel ?? world.alarm, 0);
  }

  function each(items, target, key, fn) {
    items.forEach((entity, index) => {
      if (!entity || entity.disabled || entity.active === false) return;
      const result = invoke(key, fn, entity, world, delta);
      target.push({ id: entity.id ?? index, result: snapshot(result) });
    });
  }

  if (ticking && player) {
    const request = world.gadgetRequest ?? input.gadgetPressed;
    if (request != null && request !== false) {
      const slot = request === true ? world.selectedGadget : request.slot ?? request;
      if (slot != null) gadget = invoke("gadget", triggerConservatoryGadget, world, slot, delta);
    }
    if (player.crouching || input.crouch) {
      snap = invoke("corner", resolveCrouchCornerSnap, world, delta);
    }

    each(levers, environment.louvers, "gear", evaluateLouverGearKinematics);
    each(valves, environment.steam, "steam", evaluateSteamAndSmokeOcclusion);
    environment.sound = invoke("acoustics", evaluateAcousticSurfaceRipple, world, delta);
    environment.heist = invoke("heist", evaluateTripwireAndRelicHeist, world, delta);

    guards.forEach((guard, index) => {
      if (!guard || guard.disabled || guard.active === false) return;
      const type = guard.archetype ?? guard.type ?? guard.kind ?? "warden";
      const spec = invoke("archetype", getWardenArchetypeSpec, type);
      const memory = invoke("memory", selectWardenBarkAndMemory, guard, world, delta, spec);
      actors.guards.push({
        id: guard.id ?? index,
        type,
        spec: snapshot(spec),
        memory: snapshot(memory),
        suspicion: finite(guard.suspicion, 0),
        alert: Boolean(guard.alerted ?? guard.alert)
      });
    });
    each(hounds, actors.hounds, "tracking", stepScentHoundTracking);
    each(owls, actors.owls, "optics", stepGlassOwlTurretOptics);
    alarm = invoke("alarm", stepAlarmEscalationLadder, world, delta);
  } else {
    skipped.push(player ? "simulation idle" : "missing player");
  }

  if (player) {
    advice = invoke("patience", computePatienceCrossingAdvice, world, delta);
    grade = invoke("grade", computeGhostGradeAndMedals, world, world.contracts ?? room.contracts ?? []);
  }
  const after = finite(alarm?.level, level());
  const victory = Boolean(world.justCompleted || world.events?.victory);
  const cue = victory ? "victory" : after > before ? "alert" : world.stingRequest;
  if (audible && !world.paused && seconds > 0) {
    if (ticking) {
      feedback.bed = invoke("rain", renderGlasshouseRainAndWindVoice, context,
        world.profile ?? room.profile ?? {}, delta, audio);
    }
    if (player) {
      list(world.soundEvents, audio?.sources).forEach((source, index) => {
        if (!source) return;
        const mix = invoke("pan", computeSpatialPanAndOcclusion, player, source, room);
        feedback.sources.push({ id: source.id ?? index, mix: snapshot(mix) });
      });
    }
    if (cue) {
      feedback.sting = invoke("sting", triggerStealthTensionOrVictorySting, context, cue, audio);
    }
  } else {
    skipped.push(audible ? "audio idle" : "audio unavailable");
  }

  const counts = {
    guards: actors.guards.length,
    hounds: actors.hounds.length,
    owls: actors.owls.length,
    louvers: environment.louvers.length,
    valves: environment.steam.length,
    alertGuards: actors.guards.filter(guard => guard.alert).length,
    audioSources: feedback.sources.length
  };
  return {
    ok: faults.length === 0,
    time,
    dt: delta,
    ticking,
    roomId: snapshot(world.roomId ?? room.id),
    counts,
    actors: snapshot(actors),
    environment: snapshot(environment),
    gadget: snapshot(gadget),
    cornerSnap: snapshot(snap),
    alarm: { before, after, changed: before !== after, result: snapshot(alarm) },
    advice: snapshot(advice),
    grade: snapshot(grade),
    audio: { available: audible, cue: snapshot(cue), ...snapshot(feedback) },
    calls,
    skipped,
    faults
  };
}

import { getWardenArchetypeSpec } from "../roster/warden-archetypes-dossier.js";
import { selectWardenBarkAndMemory } from "../roster/guard-memory-and-bark-lines.js";
import { stepScentHoundTracking } from "../roster/scent-hound-tracking-ai.js";
import { stepGlassOwlTurretOptics } from "../roster/glass-owl-turret-optics.js";
import { evaluateLouverGearKinematics } from "./louver-gear-and-crank-physics.js";
import { evaluateSteamAndSmokeOcclusion } from "./steam-valve-and-smoke-optics.js";
import { evaluateAcousticSurfaceRipple } from "./acoustic-surface-propagation.js";
import { evaluateTripwireAndRelicHeist } from "./bellwire-tripwire-and-relics.js";
import { triggerConservatoryGadget } from "../mechanics/gadget-belt-and-cooldowns.js";
import { stepAlarmEscalationLadder } from "../mechanics/alarm-escalation-and-cooldown.js";
import { computePatienceCrossingAdvice } from "../mechanics/patience-window-predictor.js";
import { resolveCrouchCornerSnap } from "../mechanics/crouch-corner-snap-kinematics.js";
import { computeGhostGradeAndMedals } from "../mechanics/contract-medals-and-ghost-grades.js";
import { renderGlasshouseRainAndWindVoice } from "../soundscape/conservatory-rain-and-wind-bed.js";
import { triggerStealthTensionOrVictorySting } from "../soundscape/alert-tension-and-victory-stings.js";
import { computeSpatialPanAndOcclusion } from "../soundscape/spatial-panning-and-occlusion.js";
