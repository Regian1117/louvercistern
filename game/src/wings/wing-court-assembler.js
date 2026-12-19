export function assembleConservatoryCourtBlueprint(id) {
  if (!Number.isInteger(id) || id < 0 || id >= 432) {
    throw new RangeError("Campaign room id must be an integer from 0 through 431");
  }

  // Every pass through the conservatory revisits the same twelve courts per wing.
  const courtIndex = id % 72;
  const wingIndex = Math.floor(courtIndex / 12);
  const localIndex = courtIndex % 12;
  const profileIndex = Math.floor(id / 72);
  const wing = getAllWingSummaries()[wingIndex];
  const definitions = [
    getFernCisternCourts, getLotusCloisterCourts, getPalmAqueductCourts,
    getMyrtleRotundaCourts, getIrisSluiceCourts, getLaurelVaultCourts
  ];
  const source = definitions[wingIndex]();
  const template = (source.courts ?? source)[localIndex];
  if (!template || typeof template !== "object") {
    throw new Error(wing.name + " has no blueprint for court " + (localIndex + 1));
  }

  // Patrol cursors, collected flags and crank positions belong to one attempt.
  const court = structuredClone(template);
  const resolved = resolveShiftAndWeatherProfile(profileIndex, courtIndex, wingIndex);
  if (!resolved || typeof resolved !== "object") {
    throw new Error("Missing shift and weather profile " + profileIndex);
  }
  const profile = structuredClone(resolved);
  const courtTitle = label(court.title, court.name, court.roomTitle, wing.courtTitles[localIndex]);
  const shift = label(profile.shift, profile.shiftName, profile.timeOfDay);
  const weather = label(profile.weather, profile.weatherName, profile.conditions);
  const profileTitle = label(profile.title, profile.name, profile.label)
    || [shift, weather].filter(Boolean).join(" / ")
    || "Watch " + (profileIndex + 1);
  const roomTitle = [wing.name, courtTitle, profileTitle]
    .filter((part, index, parts) => parts.indexOf(part) === index)
    .join(" · ");

  function label(...choices) {
    for (const choice of choices) {
      const value = typeof choice === "object" ? choice?.label ?? choice?.name : choice;
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    return "";
  }

  function count(value) {
    if (Array.isArray(value)) return value.length;
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  }

  const relicCount = count(court.relics) || Number(Boolean(court.relic));
  const patrolCount = count(court.patrols ?? court.guards ?? court.wardens);
  const wireCount = count(court.tripwires ?? court.bellwires);
  const mechanics = {
    relics: relicCount,
    patrols: patrolCount,
    wires: wireCount,
    pillars: count(court.pillars),
    louvers: count(court.louvers ?? court.shutters),
    valves: count(court.valves ?? court.steamValves),
    hounds: count(court.hounds),
    owls: count(court.owls ?? court.turrets)
  };

  // Each fallback objective has a measurable end-of-run condition.
  const extraction = {
    id: "escape",
    title: "Through the glasshouse",
    description: "Reach the exit with the required haul.",
    metric: "escaped",
    operator: "eq",
    target: true
  };
  const ghost = {
    id: "ghost",
    title: "Without a trace",
    description: "Escape without raising an alarm.",
    metric: "alarms",
    operator: "lte",
    target: 0
  };
  const specialist = relicCount ? {
    id: "collector",
    title: "Complete collection",
    description: "Recover every relic before leaving.",
    metric: "relicsCollected",
    operator: "gte",
    target: relicCount
  } : wireCount ? {
    id: "silent-wire",
    title: "Still bells",
    description: "Leave every bellwire undisturbed.",
    metric: "wiresTripped",
    operator: "lte",
    target: 0
  } : {
    id: "unassisted",
    title: "Empty hands",
    description: "Finish the crossing without using a gadget.",
    metric: "gadgetsUsed",
    operator: "lte",
    target: 0
  };

  const contracts = [];
  const seen = new Set();
  for (const pool of [court.contracts, profile.contracts, [extraction, ghost, specialist]]) {
    if (!Array.isArray(pool)) continue;
    for (const item of pool) {
      if (contracts.length === 3) break;
      if (!item) continue;
      const contract = typeof item === "string" ? { id: item, title: item } : item;
      const key = contract.id ?? contract.key ?? contract.title ?? contract.name;
      if (key == null || !String(key).trim() || seen.has(String(key))) continue;
      seen.add(String(key));
      contracts.push({
        ...structuredClone(contract),
        id: key,
        title: label(contract.title, contract.name, contract.label) || String(key),
        slot: contracts.length,
        roomId: id
      });
    }
  }

  return {
    ...court,
    id,
    court,
    courtIndex,
    courtId: court.id ?? courtIndex,
    localIndex,
    wingIndex,
    wing,
    wingSummary: wing,
    profileIndex,
    profile,
    courtTitle,
    roomTitle,
    title: roomTitle,
    contracts,
    mechanics,
    previousId: id === 0 ? null : id - 1,
    nextId: id === 431 ? null : id + 1,
    firstInWing: localIndex === 0,
    lastInWing: localIndex === 11,
    firstInWatch: courtIndex === 0,
    lastInWatch: courtIndex === 71
  };
}

export function getAllWingSummaries() {
  const wings = [
    ["fern-cistern", "Fern Cistern", getFernCisternCourts],
    ["lotus-cloister", "Lotus Cloister", getLotusCloisterCourts],
    ["palm-aqueduct", "Palm Aqueduct", getPalmAqueductCourts],
    ["myrtle-rotunda", "Myrtle Rotunda", getMyrtleRotundaCourts],
    ["iris-sluice", "Iris Sluice", getIrisSluiceCourts],
    ["laurel-vault", "Laurel Vault", getLaurelVaultCourts]
  ];
  return wings.map(([key, name, read], index) => {
    const source = read();
    const courts = source.courts ?? source;
    if (!Array.isArray(courts) || courts.length !== 12) {
      throw new Error(name + " requires twelve court definitions");
    }
    const firstCourt = index * 12;
    const watches = Array.from({ length: 6 }, (_, profileIndex) => {
      const firstId = firstCourt + profileIndex * 72;
      return { profileIndex, firstId, lastId: firstId + 11 };
    });
    const courtTitles = courts.map((court, i) =>
      court.title ?? court.name ?? court.roomTitle ?? "Court " + (i + 1)
    );
    const total = field => courts.reduce((sum, court) => {
      const items = court[field];
      return sum + (Array.isArray(items) ? items.length : 0);
    }, 0);
    return {
      id: source.id ?? key,
      key,
      index,
      name: source.name ?? name,
      title: source.title ?? name,
      firstCourt,
      lastCourt: firstCourt + 11,
      courtCount: courts.length,
      roomCount: courts.length * watches.length,
      courtTitles,
      watches,
      relicCount: total("relics"),
      pillarCount: total("pillars"),
      patrolCount: total("patrols") || total("guards") || total("wardens")
    };
  });
}

import { getFernCisternCourts } from "./wing-01-fern-cistern.js";
import { getLotusCloisterCourts } from "./wing-02-lotus-cloister.js";
import { getPalmAqueductCourts } from "./wing-03-palm-aqueduct.js";
import { getMyrtleRotundaCourts } from "./wing-04-myrtle-rotunda.js";
import { getIrisSluiceCourts } from "./wing-05-iris-sluice.js";
import { getLaurelVaultCourts } from "./wing-06-laurel-vault.js";
import { resolveShiftAndWeatherProfile } from "./shift-weather-presets.js";
