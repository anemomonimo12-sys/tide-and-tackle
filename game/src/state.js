// state.js — one game object: the day, the purse, the creel, the log book and
// the tackle box. Pure bookkeeping; fishing.js moves the fish, ui.js draws it.

import { SPECIES, SPOTS, BAITS, GEAR, ROD_STATS, LINE_STATS, timeBand } from './species.js';

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 302;   // waterline
export const SAND_Y = 668;      // cove floor
export const PIER_X = 330;      // end of the pier deck
export const DECK_Y = 288;      // pier deck height
export const ANGLER_X = 238;    // where our angler stands

// Deterministic RNG so screenshot stagings (and a curious player's ?seed=) repeat.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed = 20261213) {
  const log = {};
  for (const s of SPECIES) log[s.id] = { count: 0, bestKg: 0 };
  return {
    rng: mulberry32(seed),
    t: 0,                       // seconds of game time
    frozen: false,              // screenshot staging holds the clock
    phase: 'aim',               // aim|charging|casting|waiting|fight|catch|dayend
    overlay: null,              // null|'log'|'shop'
    day: 1,
    clock: 1020,                // minutes from midnight: start at golden hour
    coins: 40,
    earnedTotal: 0,
    casts: 0,
    caughtToday: 0,
    earnedToday: 0,
    bestToday: null,
    spot: 0,
    bait: 0,
    baitStock: { worm: Infinity, shrimp: 4, glow: 2 },
    gear: { rod: 0, line: 0, charm: 0 },
    creel: [],                  // kept fish awaiting sale: {id, kg, cm, value}
    log,
    aimX: 820,                  // cast target along the water
    depth: 0.45,                // lure depth 0..1 of the water column
    charge: 0,
    chargeDir: 1,
    bobber: null,               // {x, y, vx, vy, landed}
    lure: null,                 // {x, y} under the bobber
    ambient: [],                // free-swimming fish
    interested: null,           // the fish coming to inspect the bait
    bite: { stage: 'none', timer: 0, nibblesLeft: 0 },
    fight: null,                // {species, kg, cm, value, x, y, progress, tension, mood, moodTimer, slack}
    lastCatch: null,
    message: '',
    messageTimer: 0,
    toast: '',
    toastTimer: 0,
    particles: [],
    ripples: [],
    buttons: [],                // rebuilt by ui.js every frame
    muted: false,
    lean: 0,                    // -1..1 rod lean while fighting
    rodBend: 0,
    shake: 0,
  };
}

export const spotOf = (g) => SPOTS[g.spot];
export const baitOf = (g) => BAITS[g.bait];
export const bandOf = (g) => timeBand(g.clock);
export const rodOf = (g) => ROD_STATS[g.gear.rod];
export const lineOf = (g) => LINE_STATS[g.gear.line];
export const creelValue = (g) => g.creel.reduce((sum, f) => sum + f.value, 0);
export const speciesLogged = (g) => SPECIES.filter((s) => g.log[s.id].count > 0).length;

export function say(g, text, seconds = 3.2) {
  g.message = text;
  g.messageTimer = seconds;
}
export function toast(g, text, seconds = 2.6) {
  g.toast = text;
  g.toastTimer = seconds;
}

// The day moves in fishing time: a cast is a good half hour of watching water.
export function advanceClock(g, minutes) {
  g.clock = Math.min(1260, g.clock + minutes);
}
export const dayOver = (g) => g.clock >= 1230;

export function clockLabel(g) {
  const h = Math.floor(g.clock / 60);
  const m = Math.floor(g.clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Roll one fish of a species: weight skews small, length and value follow.
export function rollFish(g, species) {
  const r = Math.pow(g.rng(), 1.6);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * r;
  const cm = Math.round(species.cm[0] + (species.cm[1] - species.cm[0]) * Math.pow(r, 0.7));
  const value = Math.max(2, Math.round(species.value * (0.55 + r * 1.15)));
  return { id: species.id, kg: Math.round(kg * 100) / 100, cm, value, trophy: r > 0.86 };
}

// Which species is sniffing the bait: spot, time of day, bait and depth all vote.
export function pickSpecies(g) {
  const spot = spotOf(g).id;
  const band = bandOf(g);
  const bait = baitOf(g).id;
  const weighted = [];
  let total = 0;
  for (const s of SPECIES) {
    let w = (s.spots[spot] || 0) * (s.times[band] || 0) * (0.4 + (s.bait[bait] || 0));
    w *= [1, 0.72, 0.46, 0.26, 0.13][s.rarity - 1];   // rarity is real
    const mid = (s.depth[0] + s.depth[1]) / 2;
    w *= Math.max(0.12, 1.25 - Math.abs(g.depth - mid) * 1.7);   // depth matters
    if (g.gear.charm && s.rarity >= 3 && (band === 'dusk' || band === 'night')) w *= 1.5;
    if (w > 0) { weighted.push([s, w]); total += w; }
  }
  let roll = g.rng() * total;
  for (const [s, w] of weighted) { roll -= w; if (roll <= 0) return s; }
  return weighted[weighted.length - 1][0];
}

export function recordCatch(g, fish, kept) {
  const entry = g.log[fish.id];
  const isNew = entry.count === 0;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, fish.kg);
  g.caughtToday += 1;
  if (!g.bestToday || fish.value > g.bestToday.value) g.bestToday = fish;
  if (kept) g.creel.push(fish);
  return isNew;
}

export function sellCreel(g) {
  const value = creelValue(g);
  if (value <= 0) return 0;
  g.coins += value;
  g.earnedTotal += value;
  g.earnedToday += value;
  g.creel = [];
  return value;
}

export function nextGear(g, track) {
  return GEAR.find((item) => item.track === track && item.tier === g.gear[track] + 1) || null;
}

export function buyGear(g, track) {
  const item = nextGear(g, track);
  if (!item || g.coins < item.price) return null;
  g.coins -= item.price;
  g.gear[track] = item.tier;
  return item;
}

export function buyBait(g, baitId, packs = 5) {
  const bait = BAITS.find((b) => b.id === baitId);
  if (!bait || bait.price === 0) return false;
  const cost = bait.price * packs;
  if (g.coins < cost) return false;
  g.coins -= cost;
  g.baitStock[baitId] += packs;
  return true;
}

export function startNextDay(g) {
  g.day += 1;
  g.clock = 390;               // first light, 06:30
  g.caughtToday = 0;
  g.earnedToday = 0;
  g.bestToday = null;
  g.phase = 'aim';
  g.overlay = null;
}
