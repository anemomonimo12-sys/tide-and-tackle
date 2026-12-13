// shots.js — deterministic stagings for the entry screenshots (?shot=cover,
// bite, catch, shop). Each sets up a real game state the renderer draws as-is:
// no mock-ups, just the game paused at its best moments.

import { SURFACE_Y, say, toast } from './state.js';
import { stockAmbient, depthY, splash, sparkle } from './fishing.js';
import { speciesById } from './species.js';

function seedProgress(g) {
  // A day well fished: seven in the creel, nine species logged, coins earned.
  g.day = 3;
  g.coins = 186;
  g.earnedToday = 142;
  g.caughtToday = 9;
  const logged = {
    sprat: [14, 0.31], mullet: [9, 0.98], perch: [7, 1.42], bream: [5, 1.95],
    darter: [4, 0.71], mackerel: [3, 2.1], snapper: [2, 2.86], sunscale: [1, 3.4],
    lanternfish: [1, 0.94],
  };
  for (const [id, [count, best]] of Object.entries(logged)) {
    g.log[id] = { count, bestKg: best };
  }
  g.creel = [
    { id: 'perch', kg: 1.2, cm: 41, value: 24 }, { id: 'bream', kg: 1.8, cm: 47, value: 31 },
    { id: 'mackerel', kg: 1.6, cm: 57, value: 38 }, { id: 'snapper', kg: 2.4, cm: 63, value: 52 },
    { id: 'darter', kg: 0.5, cm: 33, value: 19 }, { id: 'mullet', kg: 0.8, cm: 37, value: 14 },
    { id: 'sunscale', kg: 2.9, cm: 66, value: 74 },
  ];
  g.bestToday = g.creel[6];
  g.gear = { rod: 1, line: 1, charm: 1 };
  g.baitStock = { worm: Infinity, shrimp: 9, glow: 6 };
}

export function stageShot(g, name) {
  g.frozen = true;
  g.t = 14.2;
  seedProgress(g);
  if (name === 'cover') {
    // Golden dusk at Moon Reef, a Violet Snapper on the line mid-surge.
    g.clock = 1065;
    g.spot = 2;
    g.bait = 1;
    g.depth = 0.62;
    stockAmbient(g, 9);
    const sp = speciesById('snapper');
    g.phase = 'fight';
    g.bobber = { x: 880, y: SURFACE_Y, landed: true, dip: 0 };
    g.lure = { x: 880, y: depthY(0.62) };
    g.fight = {
      id: sp.id, species: sp, kg: 2.86, cm: 68, value: 61, trophy: false,
      x: 838, y: SURFACE_Y + 118, progress: 0.46, tension: 74, slack: 0,
      mood: 'surge', moodTimer: 9, surgeDir: 1, length: 128, phase: 2.1, leap: 0,
    };
    g.rodBend = 0.62;
    g.lean = -1;
    splash(g, 838, SURFACE_Y, 22, 1.15);
    g.ripples.push({ x: 838, y: SURFACE_Y + 3, r: 42, age: 0.5, life: 1.6 });
    g.ripples.push({ x: 880, y: SURFACE_Y + 3, r: 20, age: 0.3, life: 1.4 });
    for (const p of g.particles) p.age = p.life * 0.35;
    say(g, 'A Violet Snapper runs for the reef!', 99);
  } else if (name === 'bite') {
    // Morning in the Kelp Beds: the bobber plunges, an Emberfin Perch has it.
    g.clock = 565;
    g.spot = 1;
    g.bait = 0;
    g.depth = 0.42;
    stockAmbient(g, 9);
    g.phase = 'waiting';
    g.bobber = { x: 812, y: SURFACE_Y, landed: true, dip: 1 };
    g.lure = { x: 812, y: depthY(0.42) };
    const sp = speciesById('perch');
    g.interested = {
      species: sp, x: 790, y: depthY(0.42), dir: 1, length: 96, phase: 1.2, state: 'bite',
    };
    g.bite = { stage: 'bite', timer: 0.8, nibblesLeft: 0 };
    splash(g, 812, SURFACE_Y, 16, 0.9);
    g.ripples.push({ x: 812, y: SURFACE_Y + 3, r: 30, age: 0.4, life: 1.5 });
    for (const p of g.particles) p.age = p.life * 0.3;
    say(g, 'IT BITES — HOOK IT!  (Space / click)', 99);
  } else if (name === 'catch') {
    // The catch card: a trophy Sunscale, counted and priced.
    g.clock = 1010;
    g.spot = 1;
    g.bait = 1;
    stockAmbient(g, 8);
    const sp = speciesById('sunscale');
    g.phase = 'catch';
    g.lastCatch = {
      id: sp.id, species: sp, kg: 3.42, cm: 74, value: 96, trophy: true,
      isNew: false, leapK: 0.45,
    };
    g.caughtToday = 10;
    sparkle(g, 640, 300, 26);
    for (const p of g.particles) p.age = p.life * 0.3;
  } else if (name === 'shop') {
    // Dusk at the stall: the day's worth, gear that changes the cast.
    g.clock = 1125;
    g.spot = 2;
    g.bait = 2;
    stockAmbient(g, 8);
    g.phase = 'aim';
    g.overlay = 'shop';
    toast(g, "Mabel: 'Snapper money spends best, love.'", 99);
  }
}
