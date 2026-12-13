// fishing.js — the cast, the wait, the bite and the fight.
// Reading the water matters: spot, time, bait and lure depth choose the fish;
// nibbles are lies, the plunge is truth; surges are telegraphed so the reel
// is a rhythm of hold and give, never a mash.

import { SPECIES, speciesById } from './species.js';
import {
  SURFACE_Y, SAND_Y, PIER_X, ANGLER_X, spotOf, baitOf, bandOf, rodOf, lineOf,
  say, toast, advanceClock, dayOver, pickSpecies, rollFish, recordCatch,
} from './state.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: ANGLER_X + 128, y: 196 };
export const depthY = (depth) => SURFACE_Y + 46 + depth * (SAND_Y - SURFACE_Y - 96);
export const maxCastX = (g) => 470 + rodOf(g).reach * 690;

export function splash(g, x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (g.rng() - 0.5) * 1.5;
    const sp = (60 + g.rng() * 170) * power;
    g.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.45 + g.rng() * 0.5, age: 0, r: 1.6 + g.rng() * 2.8, kind: 'drop',
    });
  }
  g.ripples.push({ x, y: SURFACE_Y + 3, r: 6, age: 0, life: 1.4 });
}

export function sparkle(g, x, y, n = 14, color = '#ffd76a') {
  for (let i = 0; i < n; i++) {
    const a = g.rng() * Math.PI * 2;
    const sp = 30 + g.rng() * 110;
    g.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.6 + g.rng() * 0.6, age: 0, r: 1.8 + g.rng() * 2.4, kind: 'spark', color,
    });
  }
}

// Ambient fish: the cove is alive before you cast, stocked by spot and hour.
export function stockAmbient(g, count = 8) {
  g.ambient = [];
  for (let i = 0; i < count; i++) {
    const sp = pickSpecies(g);
    const mid = (sp.depth[0] + sp.depth[1]) / 2;
    g.ambient.push({
      species: sp,
      x: 420 + g.rng() * 780,
      y: depthY(Math.max(0.03, Math.min(0.97, mid + (g.rng() - 0.5) * 0.3))),
      dir: g.rng() < 0.5 ? -1 : 1,
      speed: 14 + g.rng() * 30,
      length: 44 + g.rng() * 56 + sp.rarity * 7,
      phase: g.rng() * 9,
      turnTimer: 3 + g.rng() * 7,
    });
  }
}

function updateAmbient(g, dt) {
  for (const f of g.ambient) {
    f.turnTimer -= dt;
    if (f.turnTimer <= 0) {
      f.turnTimer = 3 + g.rng() * 7;
      if (g.rng() < 0.55) f.dir *= -1;
    }
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(g.t * 0.9 + f.phase) * 7 * dt;
    if (f.x < 390) { f.x = 390; f.dir = 1; }
    if (f.x > 1230) { f.x = 1230; f.dir = -1; }
    f.y = Math.max(SURFACE_Y + 34, Math.min(SAND_Y - 26, f.y));
  }
}

// ---- Cast -----------------------------------------------------------------
export function beginCharge(g) {
  if (g.phase !== 'aim' || g.overlay) return;
  if (g.baitStock[baitOf(g).id] <= 0) {
    say(g, `Out of ${baitOf(g).name}! Buy more in the shop (B) or switch bait (Q/E).`);
    sfx.denied();
    return;
  }
  g.phase = 'charging';
  g.charge = 0;
  g.chargeDir = 1;
}

export function releaseCast(g) {
  if (g.phase !== 'charging') return;
  const bait = baitOf(g);
  if (g.baitStock[bait.id] !== Infinity) g.baitStock[bait.id] -= 1;
  g.casts += 1;
  advanceClock(g, 25);
  // Charge sets how close to your aim marker the bobber lands: a full, clean
  // charge lands on the mark; a weak one falls short into shallower water.
  const targetX = Math.min(g.aimX, maxCastX(g));
  const landX = PIER_X + 90 + (targetX - PIER_X - 90) * (0.35 + g.charge * 0.65);
  const flight = 0.85;
  g.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    vx: (landX - ROD_TIP.x) / flight,
    vy: (SURFACE_Y - ROD_TIP.y) / flight - 0.5 * 620 * flight,
    landed: false, landX, dip: 0,
  };
  g.phase = 'casting';
  g.charge = 0;
  sfx.cast();
  say(g, '', 0);
}

function landBobber(g) {
  const b = g.bobber;
  b.landed = true;
  b.y = SURFACE_Y;
  b.vx = 0; b.vy = 0;
  g.lure = { x: b.x, y: depthY(g.depth) };
  g.phase = 'waiting';
  splash(g, b.x, SURFACE_Y, 18, 0.9);
  sfx.splash();
  scheduleBite(g);
  const band = bandOf(g);
  const mood = { dawn: 'First light on the water…', morning: 'The cove is waking up…',
    noon: 'Bright and lazy. Deep fish, maybe…', golden: 'Golden hour. Everything feeds…',
    dusk: 'Dusk. The reef fish are rising…', night: 'Lantern light on black water…' }[band];
  say(g, mood, 3.4);
}

// A fish is chosen by spot/time/bait/depth, swims in, nibbles lies, then bites.
function scheduleBite(g) {
  const sp = pickSpecies(g);
  const band = bandOf(g);
  let wait = 3.2 + g.rng() * 5.5 - sp.rarity * 0.25;
  if (g.gear.charm && (band === 'dusk' || band === 'night')) wait *= 0.65;
  if (baitOf(g).id === 'glow' && (band === 'dusk' || band === 'night')) wait *= 0.8;
  g.interested = {
    species: sp,
    x: g.lure.x + (g.rng() < 0.5 ? -1 : 1) * (260 + g.rng() * 200),
    y: g.lure.y + (g.rng() - 0.5) * 90,
    dir: 1, length: 52 + sp.rarity * 13 + g.rng() * 22,
    phase: g.rng() * 9, state: 'approach',
  };
  g.bite = { stage: 'coming', timer: Math.max(1.6, wait), nibblesLeft: 1 + Math.floor(g.rng() * 3) };
}

function updateWaiting(g, dt) {
  const b = g.bobber;
  const lure = g.lure;
  // Jigging: W/S works the lure up and down; a moving lure draws attention.
  lure.y += (depthY(g.depth) - lure.y) * Math.min(1, dt * 3);
  lure.x = b.x + Math.sin(g.t * 0.8) * 4;
  b.dip = Math.max(0, b.dip - dt * 2.2);

  const f = g.interested;
  if (!f) return;
  const bite = g.bite;
  bite.timer -= dt;

  if (bite.stage === 'coming' || bite.stage === 'nibble') {
    // Circle the lure, closer each pass.
    const orbit = bite.stage === 'coming' ? 66 : 30;
    const tx = lure.x + Math.cos(g.t * 1.15 + f.phase) * orbit;
    const ty = lure.y + Math.sin(g.t * 1.7 + f.phase) * 16;
    f.dir = tx >= f.x ? 1 : -1;
    f.x += (tx - f.x) * Math.min(1, dt * 1.15);
    f.y += (ty - f.y) * Math.min(1, dt * 1.6);
    if (bite.stage === 'coming' && bite.timer <= 0) {
      bite.stage = 'nibble';
      bite.timer = 0.75 + g.rng() * 0.9;
    } else if (bite.stage === 'nibble' && bite.timer <= 0) {
      if (bite.nibblesLeft > 0) {
        bite.nibblesLeft -= 1;
        b.dip = 0.45;                       // the lying dip
        g.ripples.push({ x: b.x, y: SURFACE_Y + 3, r: 4, age: 0, life: 0.9 });
        sfx.nibble();
        say(g, 'A nibble… wait for the plunge.', 1.6);
        bite.timer = 0.8 + g.rng() * 1.1;
      } else {
        bite.stage = 'bite';
        bite.timer = 0.95;                  // the honest window
        b.dip = 1;
        splash(g, b.x, SURFACE_Y, 12, 0.8);
        sfx.bite();
        say(g, 'IT BITES — HOOK IT!  (Space / click)', 1.2);
      }
    }
  } else if (bite.stage === 'bite') {
    f.x += (lure.x - f.x) * Math.min(1, dt * 9);
    f.y += (lure.y - f.y) * Math.min(1, dt * 9);
    b.dip = 1;
    if (bite.timer <= 0) {
      say(g, 'Too slow — it spat the hook and is gone. Wait for another…', 3);
      sfx.slip();
      fleeInterested(g);
      scheduleBite(g);
    }
  } else if (bite.stage === 'fleeing') {
    f.x += f.dir * 340 * dt;
    f.y += 60 * dt;
    if (f.x < 360 || f.x > 1260) g.interested = null;
  }
}

function fleeInterested(g) {
  if (g.interested) {
    g.interested.dir = g.interested.x < g.lure.x ? -1 : 1;
    g.bite = { stage: 'fleeing', timer: 0, nibblesLeft: 0 };
  }
}

// Pressing Space/click while waiting: hook on the plunge, scare on a nibble.
export function tryHook(g) {
  if (g.phase !== 'waiting') return;
  if (g.bite.stage === 'bite') {
    const sp = g.interested.species;
    const fish = rollFish(g, sp);
    g.fight = {
      ...fish, species: sp,
      x: g.lure.x, y: g.lure.y,
      progress: 0.06, tension: 26, slack: 0,
      mood: 'calm', moodTimer: 1.1, surgeDir: 1, reelHeld: false,
      length: 62 + sp.rarity * 15 + fish.kg * 4,
      phase: g.rng() * 9, leap: 0,
    };
    g.interested = null;
    g.phase = 'fight';
    g.shake = 5;
    splash(g, g.bobber.x, SURFACE_Y, 26, 1.25);
    sfx.hook();
    sfx.splash(true);
    say(g, `Hooked! A ${sp.name} — hold to reel, ease off when it surges!`, 3.4);
  } else if (g.bite.stage === 'nibble' || g.bite.stage === 'coming') {
    say(g, 'Too eager! You yanked the bait away. Cast again.', 3);
    sfx.slip();
    fleeInterested(g);
    endCast(g);
  }
}

export function endCast(g) {
  g.bobber = null;
  g.lure = null;
  g.interested = null;
  g.fight = null;
  g.bite = { stage: 'none', timer: 0, nibblesLeft: 0 };
  g.phase = dayOver(g) ? 'dayend' : 'aim';
  if (g.phase === 'dayend') say(g, 'The lanterns are lit. The day is done — tally up!', 4);
}

// ---- The fight --------------------------------------------------------------
// Moods cycle calm → telegraph (fish flashes, tail lashes) → surge → rest.
// Reel in calm and rest; during a surge, holding spikes tension toward the
// line's cap. Leaning (A/D) against the surge direction bleeds tension.
function updateFight(g, dt, input) {
  const f = g.fight;
  const cap = lineOf(g).tensionCap;
  const strength = f.species.strength * (0.75 + Math.min(1.1, f.kg / 4));
  f.moodTimer -= dt;
  if (f.moodTimer <= 0) {
    if (f.mood === 'calm') { f.mood = 'telegraph'; f.moodTimer = 0.55; }
    else if (f.mood === 'telegraph') {
      f.mood = 'surge'; f.moodTimer = 0.8 + g.rng() * 0.7;
      f.surgeDir = g.rng() < 0.5 ? -1 : 1;
      if (f.y < SURFACE_Y + 90 && g.rng() < 0.5) { f.leap = 1; splash(g, f.x, SURFACE_Y, 20, 1.1); sfx.splash(); }
    } else if (f.mood === 'surge') { f.mood = 'rest'; f.moodTimer = 1.0 + g.rng() * 0.8; }
    else { f.mood = 'calm'; f.moodTimer = 1.2 + g.rng() * 1.2; }
  }
  f.leap = Math.max(0, f.leap - dt * 1.4);

  const holding = input.reelHeld;
  const leanHelp = (g.lean !== 0 && g.lean === -f.surgeDir) ? 0.45 : 1;
  if (holding) {
    const gain = (f.mood === 'surge' ? 0.016 : f.mood === 'rest' ? 0.062 : 0.042)
      * rodOf(g).reel / (0.7 + strength * 0.45);
    f.progress += gain * dt * 3.2;
    const strain = f.mood === 'surge' ? 58 * strength * leanHelp
      : f.mood === 'telegraph' ? 20 : 12 + strength * 7;
    f.tension += strain * dt;
    f.slack = 0;
    if (g.rng() < dt * 9) sfx.reelClick();
    if (f.tension > cap * 0.82 && g.rng() < dt * 3) sfx.strain();
  } else {
    f.tension -= 34 * dt;
    if (f.mood === 'surge') f.progress -= 0.028 * strength * dt * 3.2;
    if (f.tension < 6) {
      f.slack += dt;
      if (f.slack > 2.6) {
        say(g, `Slack line — the ${f.species.name} shook the hook free.`, 3.4);
        sfx.slip();
        splash(g, f.x, SURFACE_Y, 14, 0.9);
        endCast(g);
        return;
      }
    } else f.slack = 0;
  }
  f.tension = Math.max(0, f.tension);
  f.progress = Math.max(0.02, f.progress);
  g.rodBend += ((f.tension / cap) - g.rodBend) * Math.min(1, dt * 6);

  if (f.tension >= cap) {
    say(g, `SNAP! The line gave way — the ${f.species.name} keeps the lure.`, 3.6);
    sfx.snap();
    g.shake = 7;
    splash(g, f.x, SURFACE_Y, 18, 1);
    endCast(g);
    return;
  }

  // Fish position: progress pulls it to the pier; surges drag it sideways/deep.
  const homeX = PIER_X + 130;
  const startX = Math.max(g.bobber ? g.bobber.x : 900, homeX + 240);
  const baseX = startX + (homeX - startX) * Math.pow(f.progress, 0.85);
  const surgePush = f.mood === 'surge' ? f.surgeDir * 46 : 0;
  f.x += ((baseX + surgePush + Math.sin(g.t * 2.6 + f.phase) * 16) - f.x) * Math.min(1, dt * 3.4);
  const targetY = depthY(g.depth) + (SURFACE_Y + 66 - depthY(g.depth)) * f.progress
    + (f.mood === 'surge' ? 34 : 0);
  f.y += (targetY - f.y) * Math.min(1, dt * 2.6);
  if (f.leap > 0) f.y -= Math.sin((1 - f.leap) * Math.PI) * 7;
  if (g.rng() < dt * 2.2) g.ripples.push({ x: f.x, y: SURFACE_Y + 3, r: 5, age: 0, life: 1.1 });

  if (f.progress >= 1) landFish(g);
}

function landFish(g) {
  const f = g.fight;
  g.lastCatch = { ...f, isNew: g.log[f.id].count === 0, leapK: 0 };
  g.phase = 'catch';
  g.shake = 3;
  splash(g, PIER_X + 120, SURFACE_Y, 30, 1.4);
  sparkle(g, ANGLER_X + 90, 210, f.species.rarity >= 4 ? 30 : 16);
  sfx.splash(true);
  sfx.catchFanfare(f.species.rarity);
  advanceClock(g, 10);
  say(g, '', 0);
}

export function resolveCatch(g, kept) {
  if (g.phase !== 'catch' || !g.lastCatch) return;
  const fish = g.lastCatch;
  const isNew = recordCatch(g, fish, kept);
  if (kept) {
    toast(g, `+1 ${fish.species.name} in the creel · worth ${fish.value}c at the shop`);
  } else {
    const bonus = Math.round(fish.value * 0.35);
    g.coins += bonus;
    g.earnedTotal += bonus;
    g.earnedToday += bonus;
    toast(g, `Released with thanks · +${bonus}c goodwill from the cove`);
    sfx.coin();
  }
  if (isNew) toast(g, `New species logged: ${fish.species.name}! (${Object.values(g.log).filter((e) => e.count > 0).length}/12)`, 3.4);
  g.lastCatch = null;
  endCast(g);
  stockAmbient(g);
}

// ---- Per-frame update ---------------------------------------------------------
export function updateFishing(g, dt, input) {
  updateAmbient(g, dt);
  if (g.phase === 'charging') {
    g.charge += g.chargeDir * dt * 1.15;
    if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
    if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
    g.rodBend = g.charge * 0.7;
  } else if (g.phase === 'casting' && g.bobber) {
    const b = g.bobber;
    b.vy += 620 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= SURFACE_Y && b.vy > 0) landBobber(g);
  } else if (g.phase === 'waiting') {
    updateWaiting(g, dt);
  } else if (g.phase === 'fight' && g.fight) {
    updateFight(g, dt, input);
  } else if (g.phase === 'catch' && g.lastCatch) {
    g.lastCatch.leapK = Math.min(1, g.lastCatch.leapK + dt * 0.85);
  }
  if (g.phase !== 'fight' && g.phase !== 'charging') {
    g.rodBend += (0 - g.rodBend) * Math.min(1, dt * 4);
  }
  // Particles and ripples always settle.
  for (const p of g.particles) {
    p.age += dt;
    p.vy += (p.kind === 'drop' ? 520 : -30) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  g.particles = g.particles.filter((p) => p.age < p.life);
  for (const r of g.ripples) { r.age += dt; r.r += 46 * dt; }
  g.ripples = g.ripples.filter((r) => r.age < r.life);
  g.shake = Math.max(0, g.shake - dt * 14);
}

export { SPECIES, speciesById, spotOf, baitOf };
