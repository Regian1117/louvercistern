export function runAutoplayStewardProbe(state, dt) {
  const world = state && typeof state === "object" ? state : {};
  const options = world.steward ?? {};
  const player = world.player ?? world.thief;
  const room = world.court ?? world.blueprint?.court ?? world.room;
  const roomId = world.roomId ?? world.blueprint?.id ?? room?.id;
  const input = world.input ?? {};
  const assertions = [];
  const warnings = [];
  const failures = [];
  const screens = [];
  const validDelta = Number.isFinite(dt) && dt >= 0;
  const seconds = validDelta ? dt : 0;
  const paused = Boolean(world.paused || world.menuOpen || world.inDialogue);
  const won = Boolean(world.completed || world.won || world.phase === "victory");
  const lost = Boolean(world.failed || world.caught || world.phase === "defeat");
  const terminal = won || lost;
  const active = !paused && !terminal;
  const elapsed = active ? seconds : 0;
  const previous = options.previous?.sample ?? options.previous ?? {};
  const attempt = world.attempt ?? world.restartCount ?? 0;
  const sameRun = previous.roomId === roomId && previous.attempt === attempt
    && previous.active === true && active;

  function check(name, passed, detail) {
    const ok = Boolean(passed);
    assertions.push({ name, ok });
    if (!ok) failures.push({ name, detail });
  }

  function number(value, fallback = 0) {
    return Number.isFinite(value) ? value : fallback;
  }

  function position(entity) {
    const x = entity?.x ?? entity?.[0];
    const y = entity?.y ?? entity?.[1];
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
  }

  function distance(a, b) {
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : null;
  }

  function duration(key, condition) {
    return condition ? (sameRun ? number(previous[key]) : 0) + elapsed : 0;
  }

  const here = position(player);
  const exit = position(world.exit ?? room?.exit ?? room?.goal);
  const relics = world.relics ?? room?.relics ?? [];
  const pending = Array.isArray(relics)
    ? relics.filter(item => item && !item.optional && !item.collected && !item.taken)
    : [];
  const target = pending.length ? position(pending[0]) : exit;
  const moved = distance(here, previous.position);
  const targetDistance = distance(here, target);
  const alarm = world.alarm?.level ?? world.alarmLevel ?? world.alarm;
  const clock = world.elapsed ?? world.time;
  const lock = world.controlLockRemaining ?? player?.stunRemaining ?? world.transitionRemaining;
  const locked = Boolean(world.controlsLocked || player?.stunned || world.transitioning || lock > 0);
  const waiting = Boolean(input.wait || options.waiting || world.autoplay?.waiting);
  const requested = Boolean(input.left || input.right || input.up || input.down
    || input.moveX || input.moveY || world.autoplay?.moving);
  const stalled = requested && !waiting && !locked && sameRun
    && moved != null && moved <= number(options.motionEpsilon, 0.0001);
  const stationarySeconds = duration("stationarySeconds", stalled);
  const frozenSeconds = duration("frozenSeconds", sameRun && Number.isFinite(clock)
    && previous.clock === clock && !waiting);
  const lockedSeconds = duration("lockedSeconds", locked && (!Number.isFinite(lock)
    || (sameRun && lock >= previous.lock)));
  const restart = Boolean(world.canRestart || world.actions?.restart || world.restart
    || world.canRetry || world.respawnRemaining > 0);
  const leave = Boolean(world.canExit || world.actions?.menu || world.canReturnToMenu);
  const advance = Boolean(world.canAdvance || world.actions?.next || world.nextRoom
    || world.campaignComplete || world.autoAdvanceRemaining > 0);

  check("state", state && typeof state === "object", "Simulation state is absent");
  check("delta", validDelta, "Frame duration must be finite and nonnegative");
  check("phase", !(won && lost), "Victory and capture are both active");
  if (roomId != null && typeof roomId === "number") {
    check("room", Number.isInteger(roomId) && roomId >= 0 && roomId < 432,
      "Campaign room index is out of range");
  }
  if (active) {
    check("position", here, "Player coordinates are missing or nonfinite");
    check("objective", target, "No usable required pickup or exit");
    const bounds = room?.bounds ?? room;
    const width = bounds?.width ?? bounds?.w;
    const height = bounds?.height ?? bounds?.h;
    const left = bounds?.left ?? bounds?.x ?? 0;
    const top = bounds?.top ?? bounds?.y ?? 0;
    if (here && Number.isFinite(width) && Number.isFinite(height)) {
      check("inside", here.x >= left && here.x <= left + width
        && here.y >= top && here.y <= top + height, "Player has left playable bounds");
    }
    if (clock != null) check("clock", Number.isFinite(clock), "Invalid simulation clock");
    if (typeof alarm === "number") check("alarm", Number.isFinite(alarm), "Invalid alarm level");
    if (lock != null) check("timer", Number.isFinite(lock), "Control timer is nonfinite");
    check("motion", stationarySeconds < number(options.stallLimit, 8),
      "Movement requested continuously without displacement");
    check("simulation", frozenSeconds < number(options.freezeLimit, 3),
      "Active play clock has stopped");
    check("controls", lockedSeconds < number(options.lockLimit, 12),
      "Control lock persists without timer progress");
    if (world.exitLocked && pending.length === 0) {
      check("unlock", world.exitUnlockRemaining > 0 || world.canUnlockExit
        || world.remainingObjectives > 0 || world.exitKey || world.transitioning,
      "Exit remains locked with no visible unlock condition");
    }
  }
  if (lost) check("retry", restart || leave, "Capture has no recovery action");
  if (won) check("continue", advance || leave || restart, "Victory has no continuation");
  if (!sameRun && active) warnings.push("Temporal checks need another sample from this attempt");

  let audit = null;
  const courts = options.courts ?? world.courts;
  if (courts && options.audit !== false) {
    try {
      audit = auditAllConservatoryGhostRoutes(courts);
      check("campaign", audit.ok, audit.issues.slice(0, 4).join(" | "));
    } catch (error) {
      check("campaign", false, String(error.message));
    }
  } else warnings.push("Campaign routes were not sampled");

  // Persistence checks use an explicitly supplied scratch store.
  let persistence = null;
  if (options.scratchStorage && options.testPersistence) {
    try {
      const progress = structuredClone(world.progress ?? {});
      const store = options.scratchStorage;
      const saved = loadOrSaveCampaignProgress("save", progress, store);
      const loaded = loadOrSaveCampaignProgress("load", undefined, store);
      const restored = loaded?.progress ?? loaded;
      const keys = Object.keys(progress);
      const matches = keys.length > 0 && keys.every(key =>
        JSON.stringify(progress[key]) === JSON.stringify(restored?.[key]));
      persistence = { saved: saved !== false, matches, fields: keys.length };
      check("progress", saved !== false && matches, "Progress round trip failed");
    } catch (error) {
      check("progress", false, String(error.message));
    }
  }

  const ctx = options.context ?? world.ctx;
  if (ctx && options.render !== false) {
    const renderers = [
      ["rail", renderTacticalRailHud],
      ["belt", renderToolBeltFooter],
      ["minimap", renderWingMinimapPreview],
      ["replay", renderRouteReplayTelemetry]
    ];
    for (const [name, render] of renderers) {
      try {
        ctx.save();
        try {
          render(ctx, world, seconds);
        } finally {
          ctx.restore();
        }
        screens.push(name);
        check(name, true);
      } catch (error) {
        check(name, false, String(error.message));
      }
    }
  }

  const sample = {
    roomId, attempt, active, position: here, clock, lock,
    stationarySeconds, frozenSeconds, lockedSeconds,
    targetDistance, remaining: pending.length,
    frame: sameRun ? number(previous.frame) + 1 : 1
  };
  const softlocks = failures.filter(item => [
    "retry", "continue", "motion", "simulation", "controls", "unlock", "objective", "inside"
  ].includes(item.name));
  return {
    ok: failures.length === 0,
    zeroSoftlocks: softlocks.length === 0 && (!active || Boolean(here && sameRun && validDelta)),
    softlocks,
    sample,
    assertions,
    warnings,
    failures,
    audit,
    persistence,
    screens,
    target,
    waiting,
    requested,
    moved,
    recovery: { restart, leave, advance }
  };
}

import { loadOrSaveCampaignProgress } from "./campaign-save-persistence.js";
import { auditAllConservatoryGhostRoutes } from "./ghost-route-solver-verifier.js";
import { renderTacticalRailHud } from "../screens/tactical-rail-hud-renderer.js";
import { renderToolBeltFooter } from "../screens/tool-belt-footer-renderer.js";
import { renderWingMinimapPreview } from "../screens/wing-minimap-preview-renderer.js";
import { renderRouteReplayTelemetry } from "../screens/route-replay-telemetry-renderer.js";
