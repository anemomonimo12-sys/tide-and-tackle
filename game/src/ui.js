// ui.js — everything the angler reads: the HUD, spot and bait selectors, the
// tension meter, the catch card, the log book and the tackle shop. Panels sit
// at the frame's edges so the water stays the picture.

import { SPECIES, SPOTS, BAITS, GEAR, BAND_LABEL, speciesById } from './species.js';
import {
  W, H, spotOf, baitOf, bandOf, rodOf, lineOf, creelValue, speciesLogged,
  clockLabel, say, toast, sellCreel, buyGear, buyBait, nextGear, startNextDay,
} from './state.js';
import { resolveCatch, stockAmbient, endCast } from './fishing.js';
import { drawFish } from './fish-art.js';
import { rr } from './render.js';
import { sfx } from './audio.js';

const INK = '#fff7e0';
const GOLD = '#ffd76a';
const PANEL = 'rgba(10,32,46,0.82)';
const PANEL_EDGE = 'rgba(255,214,150,0.35)';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  rr(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.4;
  rr(ctx, x, y, w, h, r);
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

function button(g, ctx, x, y, w, h, action, label, opts = {}) {
  const hover = g.mouse && g.mouse.x >= x && g.mouse.x <= x + w && g.mouse.y >= y && g.mouse.y <= y + h;
  ctx.fillStyle = opts.active ? 'rgba(242,193,78,0.92)'
    : opts.disabled ? 'rgba(70,85,95,0.55)'
    : hover ? 'rgba(46,110,130,0.95)' : 'rgba(23,64,84,0.92)';
  rr(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = opts.active ? '#ffe9a8' : PANEL_EDGE;
  ctx.lineWidth = 1.3;
  rr(ctx, x, y, w, h, 9);
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (opts.size || 16) * 0.36, opts.size || 16,
    opts.active ? '#2c2110' : opts.disabled ? 'rgba(255,247,224,0.45)' : INK, 'center', true);
  if (!opts.disabled) g.buttons.push({ x, y, w, h, action });
}

const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

function drawHud(g, ctx) {
  panel(ctx, 14, 12, 292, 62);
  text(ctx, 'Tide & Tackle', 30, 40, 26, GOLD, 'left', true);
  text(ctx, 'Dusk at Lantern Cove', 30, 62, 15, 'rgba(255,247,224,0.8)');

  panel(ctx, 452, 12, 376, 62);
  const band = BAND_LABEL[bandOf(g)];
  text(ctx, `Day ${g.day}   ·   ${clockLabel(g)}   ·   ${band}`, W / 2, 40, 23, INK, 'center', true);
  // Day arc: dawn to night with a moving marker.
  const arcX = 492; const arcW = 296;
  ctx.strokeStyle = 'rgba(255,247,224,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(arcX, 60); ctx.lineTo(arcX + arcW, 60); ctx.stroke();
  const k = Math.max(0, Math.min(1, (g.clock - 360) / 900));
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(arcX + arcW * k, 60, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, '06:00', arcX, 60 - 8, 11, 'rgba(255,247,224,0.6)', 'center');
  text(ctx, '21:00', arcX + arcW, 60 - 8, 11, 'rgba(255,247,224,0.6)', 'center');

  panel(ctx, 852, 12, 414, 62);
  text(ctx, `${g.coins}c`, 878, 52, 27, GOLD, 'left', true);
  text(ctx, 'coins', 878 + ctx.measureText(`${g.coins}c`).width + 8, 52, 14, 'rgba(255,247,224,0.75)');
  text(ctx, `Creel ${g.creel.length} · ${creelValue(g)}c`, 1010, 38, 17, INK, 'left', true);
  text(ctx, `Log ${speciesLogged(g)}/12 species`, 1010, 60, 15, 'rgba(255,247,224,0.85)');
  button(g, ctx, 1152, 22, 50, 42, 'log', 'Log', { size: 15 });
  button(g, ctx, 1208, 22, 50, 42, 'shop', 'Shop', { size: 15 });
}

function drawSelectors(g, ctx) {
  if (g.overlay || g.phase === 'catch' || g.phase === 'dayend') return;
  // Spots, bottom-left over the pier water.
  panel(ctx, 14, 470, 252, 152);
  text(ctx, 'FISHING SPOT', 30, 496, 13, GOLD, 'left', true);
  SPOTS.forEach((spot, i) => {
    button(g, ctx, 26, 506 + i * 38, 228, 32, `spot:${i}`,
      `${i + 1}  ${spot.name}`, { active: g.spot === i, size: 16 });
  });
  // Bait + depth, bottom-centre-left.
  panel(ctx, 280, 470, 252, 152);
  text(ctx, 'BAIT  (Q / E)', 296, 496, 13, GOLD, 'left', true);
  BAITS.forEach((bait, i) => {
    const stock = g.baitStock[bait.id];
    const label = `${bait.name}${stock === Infinity ? '' : ` ×${stock}`}`;
    button(g, ctx, 292, 506 + i * 38, 228, 32, `bait:${i}`, label,
      { active: g.bait === i, size: 16, disabled: stock <= 0 });
  });
  // Tackle summary, bottom-right.
  panel(ctx, 1006, 540, 260, 82);
  text(ctx, rodOf(g).name, 1022, 568, 16, INK, 'left', true);
  text(ctx, lineOf(g).name + (g.gear.charm ? ' · Lantern Charm' : ''), 1022, 592, 15, 'rgba(255,247,224,0.85)');
  text(ctx, spotOf(g).hint, 1022, 613, 13.5, GOLD);
}

function drawFightMeter(g, ctx) {
  if (g.phase !== 'fight' || !g.fight) return;
  const f = g.fight;
  const cap = lineOf(g).tensionCap;
  panel(ctx, 356, 88, 568, 104);
  text(ctx, `${f.species.name}  ·  ${f.kg.toFixed(2)} kg`, W / 2, 118, 21, INK, 'center', true);
  const moodText = {
    calm: 'Steady… reel her in', telegraph: 'Tail lashing — a surge is coming!',
    surge: 'SURGE! Ease off, lean against it (A/D)', rest: 'It rests — reel now!',
  }[f.mood];
  text(ctx, moodText, W / 2, 142, 16.5, f.mood === 'surge' ? '#ff9a7a' : GOLD, 'center', true);
  // Progress to the pier.
  const bx = 392; const bw = 496;
  ctx.fillStyle = 'rgba(255,247,224,0.16)';
  rr(ctx, bx, 152, bw, 12, 6); ctx.fill();
  ctx.fillStyle = '#7fd4a8';
  rr(ctx, bx, 152, Math.max(12, bw * f.progress), 12, 6); ctx.fill();
  text(ctx, 'pier', bx + 2, 148, 12, 'rgba(255,247,224,0.7)');
  // Tension against the line's cap, zoned green → amber → red.
  const ty = 172;
  const zones = [[0, 0.55, '#57b87a'], [0.55, 0.8, '#f2c14e'], [0.8, 1, '#e05a4e']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.4;
    rr(ctx, bx + bw * a, ty, bw * (b - a), 13, 5); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tk = Math.min(1, f.tension / cap);
  ctx.fillStyle = tk > 0.8 ? '#ff6a5a' : tk > 0.55 ? '#ffd76a' : '#8fe8b0';
  rr(ctx, bx, ty, Math.max(10, bw * tk), 13, 5); ctx.fill();
  text(ctx, 'LINE TENSION', bx + bw - 6, ty + 11, 11, 'rgba(20,32,42,0.85)', 'right', true);
  if (f.slack > 0.4) text(ctx, 'SLACK!', bx + bw / 2, ty + 12, 15, '#ff9a7a', 'center', true);
}

function drawCatchCard(g, ctx) {
  if (g.phase !== 'catch' || !g.lastCatch) return;
  const f = g.lastCatch;
  const sp = f.species;
  ctx.fillStyle = 'rgba(5,18,28,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = 330; const y = 104; const w = 620; const h = 478;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'CAUGHT!', W / 2, y + 52, 38, GOLD, 'center', true);
  if (f.isNew) {
    ctx.fillStyle = '#d64550';
    rr(ctx, W / 2 + 118, y + 18, 132, 34, 17); ctx.fill();
    text(ctx, 'NEW SPECIES', W / 2 + 184, y + 41, 15, '#ffffff', 'center', true);
  }
  if (f.trophy) text(ctx, '★ TROPHY SIZE ★', W / 2, y + 80, 17, '#ffb84d', 'center', true);
  // The fish, big, still dripping light.
  const halo = ctx.createRadialGradient(W / 2, y + 190, 10, W / 2, y + 190, 230);
  halo.addColorStop(0, 'rgba(127,212,200,0.35)');
  halo.addColorStop(1, 'rgba(127,212,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y + 70, w, 250);
  const leap = Math.sin(Math.min(1, f.leapK) * Math.PI);
  drawFish(ctx, sp, W / 2, y + 196 - leap * 26, 330, g.t, { wiggle: 0.22, hooked: true, tilt: -leap * 0.16 });
  text(ctx, sp.name, W / 2, y + 308, 34, INK, 'center', true);
  text(ctx, stars(sp.rarity), W / 2, y + 336, 22, GOLD, 'center');
  text(ctx, `${f.kg.toFixed(2)} kg   ·   ${f.cm} cm   ·   worth ${f.value}c`, W / 2, y + 368, 21, INK, 'center', true);
  text(ctx, sp.blurb, W / 2, y + 394, 16, 'rgba(255,247,224,0.8)', 'center');
  const bonus = Math.round(f.value * 0.35);
  button(g, ctx, x + 52, y + h - 62, 240, 46, 'keep', `Keep in creel  (Enter)`, { size: 17 });
  button(g, ctx, x + w - 292, y + h - 62, 240, 46, 'release', `Release  +${bonus}c  (R)`, { size: 17 });
}

function drawLog(g, ctx) {
  if (g.overlay !== 'log') return;
  ctx.fillStyle = 'rgba(5,18,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 120; const y = 84; const w = 1040; const h = 556;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'The Cove Log Book', x + 36, y + 52, 34, GOLD, 'left', true);
  text(ctx, `${speciesLogged(g)} of 12 species · Day ${g.day}: ${g.caughtToday} caught · creel worth ${creelValue(g)}c · earned ${g.earnedToday}c today`,
    x + 36, y + 82, 17, 'rgba(255,247,224,0.9)');
  button(g, ctx, x + w - 118, y + 24, 84, 40, 'close', 'Close', { size: 16 });
  const cw = 238; const ch = 132;
  SPECIES.forEach((sp, i) => {
    const cx = x + 36 + (i % 4) * (cw + 12);
    const cy = y + 104 + Math.floor(i / 4) * (ch + 12);
    const entry = g.log[sp.id];
    const known = entry.count > 0;
    ctx.fillStyle = known ? 'rgba(46,110,130,0.4)' : 'rgba(20,40,55,0.55)';
    rr(ctx, cx, cy, cw, ch, 12); ctx.fill();
    ctx.strokeStyle = known && sp.rarity >= 4 ? 'rgba(255,215,106,0.8)' : PANEL_EDGE;
    ctx.lineWidth = known && sp.rarity >= 4 ? 2 : 1.2;
    rr(ctx, cx, cy, cw, ch, 12); ctx.stroke();
    drawFish(ctx, sp, cx + cw / 2, cy + 44, 128, g.t, { silhouette: !known, phase: i * 1.3, wiggle: 0.1 });
    text(ctx, known ? sp.name : '· · · unknown · · ·', cx + cw / 2, cy + 92, 17,
      known ? INK : 'rgba(255,247,224,0.5)', 'center', true);
    text(ctx, stars(sp.rarity), cx + cw / 2, cy + 112, 14, GOLD, 'center');
    text(ctx, known ? `caught ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg` : sp.blurb,
      cx + cw / 2, cy + 128, 12.5, 'rgba(255,247,224,0.75)', 'center');
  });
}

function drawShop(g, ctx) {
  if (g.overlay !== 'shop') return;
  ctx.fillStyle = 'rgba(5,18,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 170; const y = 84; const w = 940; const h = 556;
  panel(ctx, x, y, w, h, 20);
  text(ctx, "Mabel's Tackle & Fish Stall", x + 36, y + 52, 33, GOLD, 'left', true);
  text(ctx, `Purse: ${g.coins}c`, x + w - 140, y + 52, 24, GOLD, 'right', true);
  button(g, ctx, x + w - 118, y + 22, 84, 40, 'close', 'Close', { size: 15 });

  // Left column: what the day was worth, and selling it.
  panel(ctx, x + 36, y + 96, 372, 210);
  text(ctx, "TODAY'S HAUL", x + 60, y + 130, 15, GOLD, 'left', true);
  text(ctx, `${g.caughtToday} fish caught`, x + 60, y + 162, 19, INK);
  text(ctx, `Creel: ${g.creel.length} fish · ${creelValue(g)}c`, x + 60, y + 192, 19, INK);
  text(ctx, `Earned today: ${g.earnedToday}c`, x + 60, y + 222, 19, INK);
  if (g.bestToday) {
    text(ctx, `Best: ${speciesById(g.bestToday.id).name} ${g.bestToday.kg.toFixed(2)} kg`,
      x + 60, y + 252, 16.5, 'rgba(255,247,224,0.85)');
  }
  button(g, ctx, x + 60, y + 316 - 52, 324, 46, 'sell',
    g.creel.length ? `Sell the creel  +${creelValue(g)}c` : 'Creel is empty',
    { size: 18, disabled: g.creel.length === 0 });

  // Bait shelf.
  panel(ctx, x + 36, y + 322, 372, 196);
  text(ctx, 'BAIT SHELF', x + 60, y + 356, 15, GOLD, 'left', true);
  BAITS.slice(1).forEach((bait, i) => {
    const by = y + 372 + i * 68;
    text(ctx, `${bait.name} ×${g.baitStock[bait.id]}`, x + 60, by + 24, 18, INK, 'left', true);
    text(ctx, bait.hint, x + 60, by + 46, 13.5, 'rgba(255,247,224,0.75)');
    button(g, ctx, x + 292, by, 92, 42, `buybait:${bait.id}`, `5 for ${bait.price * 5}c`,
      { size: 14.5, disabled: g.coins < bait.price * 5 });
  });

  // Right column: gear tracks.
  panel(ctx, x + 432, y + 96, 472, 422);
  text(ctx, 'GEAR — changes the cast and the fight', x + 456, y + 130, 15, GOLD, 'left', true);
  const rows = [
    ['rod', rodOf(g).name], ['line', lineOf(g).name],
    ['charm', g.gear.charm ? 'Lantern Charm' : 'No charm yet'],
  ];
  rows.forEach(([track, owned], i) => {
    const ry = y + 148 + i * 122;
    const item = nextGear(g, track);
    text(ctx, owned, x + 456, ry + 26, 20, INK, 'left', true);
    if (item) {
      text(ctx, `Next: ${item.name}`, x + 456, ry + 56, 17, GOLD);
      text(ctx, item.hint, x + 456, ry + 80, 14.5, 'rgba(255,247,224,0.8)');
      button(g, ctx, x + 744, ry + 30, 136, 48, `buygear:${track}`, `Buy ${item.price}c`,
        { size: 17, disabled: g.coins < item.price });
    } else {
      text(ctx, 'Finest in the cove. Nothing better to buy.', x + 456, ry + 58, 15.5, 'rgba(255,247,224,0.8)');
    }
  });
  void GEAR;
}

function drawDayEnd(g, ctx) {
  if (g.phase !== 'dayend' || g.overlay) return;
  ctx.fillStyle = 'rgba(5,18,28,0.5)';
  ctx.fillRect(0, 0, W, H);
  const x = 360; const y = 150; const w = 560; const h = 400;
  panel(ctx, x, y, w, h, 20);
  text(ctx, `Day ${g.day} at Lantern Cove`, W / 2, y + 62, 34, GOLD, 'center', true);
  text(ctx, 'The lanterns are lit and Miso is asleep on the crates.', W / 2, y + 94, 16.5, 'rgba(255,247,224,0.85)', 'center');
  const lines = [
    `Fish caught today: ${g.caughtToday}`,
    `Coins earned today: ${g.earnedToday}c`,
    `Still in the creel: ${g.creel.length} fish (${creelValue(g)}c)`,
    g.bestToday ? `Best of the day: ${speciesById(g.bestToday.id).name}, ${g.bestToday.kg.toFixed(2)} kg` : 'Best of the day: the one that got away',
    `Log book: ${speciesLogged(g)} of 12 species`,
    `Purse: ${g.coins}c`,
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, y + 142 + i * 34, 20, INK, 'center'));
  button(g, ctx, x + 44, y + h - 72, 220, 50, 'shop', 'Sell & shop (B)', { size: 17 });
  button(g, ctx, x + w - 264, y + h - 72, 220, 50, 'nextday', `Start Day ${g.day + 1}`, { size: 17, active: true });
}

export function drawUi(g, ctx) {
  g.buttons = [];
  drawHud(g, ctx);
  drawSelectors(g, ctx);
  drawFightMeter(g, ctx);

  if (g.message && g.messageTimer > 0 && !g.overlay && g.phase !== 'catch') {
    ctx.font = 'bold 20px Georgia, serif';
    const w = ctx.measureText(g.message).width + 44;
    panel(ctx, (W - w) / 2, g.phase === 'fight' ? 202 : 88, w, 42, 21);
    text(ctx, g.message, W / 2, (g.phase === 'fight' ? 202 : 88) + 28, 20, INK, 'center', true);
  }

  drawCatchCard(g, ctx);
  drawLog(g, ctx);
  drawShop(g, ctx);
  drawDayEnd(g, ctx);
  if (g.toast && g.toastTimer > 0) {
    ctx.font = 'bold 17px Georgia, serif';
    const w = ctx.measureText(g.toast).width + 40;
    ctx.fillStyle = 'rgba(60,44,14,0.88)';
    rr(ctx, (W - w) / 2, H - 96, w, 38, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.6)';
    rr(ctx, (W - w) / 2, H - 96, w, 38, 19); ctx.stroke();
    text(ctx, g.toast, W / 2, H - 71, 17, GOLD, 'center', true);
  }

  // Controls hint along the very bottom, always there, never in the way.
  ctx.fillStyle = 'rgba(6,22,34,0.78)';
  ctx.fillRect(0, H - 42, W, 42);
  const hints = g.overlay
    ? 'Esc / Close — back to the water'
    : g.phase === 'aim' || g.phase === 'charging'
      ? 'Mouse aim · W/S lure depth · hold & release SPACE to cast · 1/2/3 spot · Q/E bait · L log · B shop'
      : g.phase === 'waiting'
        ? 'Watch the bobber: nibbles lie, the plunge is truth — SPACE / click to hook · W/S jig the lure'
        : g.phase === 'fight'
          ? 'Hold SPACE / mouse to reel · release through surges · A/D lean against the run'
          : g.phase === 'catch'
            ? 'Enter — keep in creel · R — release for goodwill coins'
            : 'B — sell the day · Enter — start tomorrow';
  text(ctx, hints, W / 2, H - 15, 16.5, 'rgba(255,247,224,0.92)', 'center');
}

// One place where every clickable thing does its work.
export function handleAction(g, action) {
  if (action === 'log') { g.overlay = 'log'; sfx.page(); }
  else if (action === 'shop') { g.overlay = 'shop'; sfx.page(); }
  else if (action === 'close') { g.overlay = null; }
  else if (action.startsWith('spot:')) {
    const spot = Number(action.slice(5));
    if (spot !== g.spot && (g.phase === 'aim')) {
      g.spot = spot;
      g.depth = (SPOTS[spot].depthBand[0] + SPOTS[spot].depthBand[1]) / 2;
      stockAmbient(g);
      say(g, `${SPOTS[spot].name} — ${SPOTS[spot].hint}.`);
      sfx.page();
    } else if (g.phase !== 'aim') say(g, 'Finish this cast before moving spots.');
  } else if (action.startsWith('bait:')) {
    g.bait = Number(action.slice(5));
    say(g, `Bait: ${baitOf(g).name} — ${baitOf(g).hint}.`);
  } else if (action === 'sell') {
    const value = sellCreel(g);
    if (value > 0) { toast(g, `Sold the creel for ${value}c. Mabel approves.`); sfx.coin(); }
  } else if (action.startsWith('buygear:')) {
    const item = buyGear(g, action.slice(8));
    if (item) { toast(g, `${item.name} is yours. Feel the difference.`); sfx.buy(); }
    else sfx.denied();
  } else if (action.startsWith('buybait:')) {
    if (buyBait(g, action.slice(8))) { toast(g, 'Bait restocked.'); sfx.buy(); }
    else sfx.denied();
  } else if (action === 'keep') resolveCatch(g, true);
  else if (action === 'release') resolveCatch(g, false);
  else if (action === 'nextday') {
    startNextDay(g);
    stockAmbient(g);
    say(g, `Day ${g.day}. First light, flat water, hungry fish.`);
  }
  void endCast;
}
