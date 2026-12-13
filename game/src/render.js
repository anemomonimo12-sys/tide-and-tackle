// render.js — Lantern Cove itself: a sky that turns with the clock, a pier with
// its angler and cat, and the water shown in cross-section so every fish, the
// lure and the line are always readable. All vector drawing, no image files.

import { W, H, SURFACE_Y, SAND_Y, PIER_X, DECK_Y, ANGLER_X, bandOf } from './state.js';
import { ROD_TIP, depthY, maxCastX } from './fishing.js';
import { drawFish } from './fish-art.js';

// Sky/water palettes keyed by clock minute; colours lerp between neighbours.
const PALETTES = [
  { at: 360, sky: ['#7d6ba8', '#e8a0a0', '#f7cf9e'], sun: '#ffd9a0', water: ['#3d7d96', '#173f57'], hill: '#4a5d7d', cloud: 'rgba(255,225,210,0.75)', dark: 0.25 },
  { at: 540, sky: ['#5fa8d3', '#a8d4ea', '#e6f2e8'], sun: '#fff3c4', water: ['#3f9db8', '#1b5a78'], hill: '#5d7f8c', cloud: 'rgba(255,255,255,0.85)', dark: 0 },
  { at: 780, sky: ['#3f8fd2', '#8ecfec', '#dff3f2'], sun: '#fffbe0', water: ['#35a8c4', '#16607e'], hill: '#4f7d8a', cloud: 'rgba(255,255,255,0.9)', dark: 0 },
  { at: 1020, sky: ['#5a6bb0', '#e88a5f', '#f9c86e'], sun: '#ffb84d', water: ['#2e7d96', '#143c56'], hill: '#4c4a6e', cloud: 'rgba(255,205,170,0.8)', dark: 0.18 },
  { at: 1140, sky: ['#2e3260', '#9a5570', '#e88a5f'], sun: '#ff8a4d', water: ['#245a78', '#0e2c44'], hill: '#33355c', cloud: 'rgba(230,170,180,0.55)', dark: 0.42 },
  { at: 1260, sky: ['#0b1430', '#1d2c52', '#33477a'], sun: '#e8ecf5', water: ['#173f5c', '#081e33'], hill: '#1a2440', cloud: 'rgba(160,180,220,0.35)', dark: 0.65 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function lerpColor(a, b, k) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * k)).join(',')})`;
}
export function paletteAt(clock) {
  let i = 0;
  while (i < PALETTES.length - 2 && clock > PALETTES[i + 1].at) i++;
  const a = PALETTES[i]; const b = PALETTES[i + 1];
  const k = Math.max(0, Math.min(1, (clock - a.at) / (b.at - a.at)));
  return {
    sky: a.sky.map((c, j) => lerpColor(c, b.sky[j], k)),
    sun: lerpColor(a.sun, b.sun, k),
    water: a.water.map((c, j) => lerpColor(c, b.water[j], k)),
    hill: lerpColor(a.hill, b.hill, k),
    cloud: k < 0.5 ? a.cloud : b.cloud,
    dark: a.dark + (b.dark - a.dark) * k,
  };
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Fixed scatter so the cove furniture never jumps between frames.
const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 173) % W, y: (i * 97) % 250, r: 0.8 + (i % 3) * 0.6, tw: i * 1.7,
}));
const BUBBLES = Array.from({ length: 26 }, (_, i) => ({
  x: 400 + ((i * 211) % 840), seed: i * 0.37, r: 1.5 + (i % 4),
}));
const KELP = [520, 585, 655, 905, 985, 1090, 1175];
const CORAL = [470, 760, 1030, 1205];

function drawSky(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, pal.sky[0]);
  grad.addColorStop(0.62, pal.sky[1]);
  grad.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y + 2);

  if (pal.dark > 0.3) {
    ctx.fillStyle = '#ffffff';
    for (const s of STARS) {
      ctx.globalAlpha = (pal.dark - 0.25) * (0.55 + 0.45 * Math.sin(g.t * 1.6 + s.tw));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun arcs across the day; after dusk it hands over to the moon.
  const dayK = Math.max(0, Math.min(1, (g.clock - 360) / 840));
  const sunX = 180 + dayK * 900;
  const sunY = 258 - Math.sin(dayK * Math.PI) * 185;
  if (g.clock < 1190) {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    glow.addColorStop(0, pal.sun);
    glow.addColorStop(0.25, 'rgba(255,205,130,0.45)');
    glow.addColorStop(1, 'rgba(255,205,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#e9edf6';
    ctx.beginPath(); ctx.arc(1050, 84, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sky[0];
    ctx.beginPath(); ctx.arc(1064, 76, 24, 0, Math.PI * 2); ctx.fill();
  }

  // Drifting clouds, three soft puffs each.
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + g.t * (5 + i)) % (W + 260)) - 130;
    const cy = 44 + (i % 3) * 42;
    const s = 0.75 + (i % 3) * 0.3;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Far headland with its lighthouse, right of frame.
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(930, SURFACE_Y);
  ctx.quadraticCurveTo(1030, 196, 1140, 214);
  ctx.quadraticCurveTo(1230, 226, W, 252);
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillRect(1106, 150, 17, 66);
  ctx.fillStyle = '#c24e33';
  ctx.fillRect(1106, 164, 17, 11);
  ctx.fillRect(1106, 188, 17, 11);
  ctx.fillStyle = '#33404f';
  ctx.beginPath();
  ctx.moveTo(1101, 150); ctx.lineTo(1114, 134); ctx.lineTo(1128, 150); ctx.closePath(); ctx.fill();
  if (pal.dark > 0.12) {
    const sweep = Math.sin(g.t * 0.45) * 0.5;
    const beam = ctx.createLinearGradient(1114, 146, 1114 - 330, 146 + sweep * 90);
    beam.addColorStop(0, `rgba(255,236,170,${0.5 * pal.dark + 0.12})`);
    beam.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(1114, 146);
    ctx.lineTo(784, 118 + sweep * 90);
    ctx.lineTo(784, 176 + sweep * 90);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(1114, 146, 5, 0, Math.PI * 2); ctx.fill();

  // Birds, far off, in the lit hours.
  if (pal.dark < 0.45) {
    ctx.strokeStyle = 'rgba(40,55,75,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 331 + g.t * 16) % (W + 120)) - 60;
      const by = 78 + i * 26 + Math.sin(g.t * 1.3 + i * 2) * 6;
      const flap = Math.sin(g.t * 7 + i * 1.9) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function drawWater(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, pal.water[0]);
  grad.addColorStop(1, pal.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Light shafts slanting down, fainter as the day dies.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, SURFACE_Y, W, H - SURFACE_Y); ctx.clip();
  ctx.globalAlpha = 0.16 * (1 - pal.dark);
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < 5; i++) {
    const x = 430 + i * 190 + Math.sin(g.t * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 62, SURFACE_Y);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sun glitter path on the surface.
  if (g.clock < 1190) {
    const dayK = Math.max(0, Math.min(1, (g.clock - 360) / 840));
    const sunX = 180 + dayK * 900;
    ctx.fillStyle = 'rgba(255,220,150,0.5)';
    for (let i = 0; i < 26; i++) {
      const y = SURFACE_Y + 6 + i * 7;
      const spread = 26 + i * 5.5;
      const x = sunX + Math.sin(i * 12.9 + g.t * 2.2) * spread;
      ctx.globalAlpha = 0.34 * (1 - i / 30) * (0.6 + 0.4 * Math.sin(g.t * 3 + i * 2.4));
      ctx.fillRect(x - 13, y, 26, 2.4);
    }
    ctx.globalAlpha = 1;
  }

  // Cove floor: sand, rocks, kelp and coral — denser at the wilder spots.
  ctx.fillStyle = pal.dark > 0.4 ? '#5c5a4a' : '#c9b183';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, SAND_Y + 26);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, SAND_Y + Math.sin(x * 0.011) * 13);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(90,80,60,0.5)';
  for (let i = 0; i < 22; i++) {
    const x = 360 + ((i * 173) % 880);
    ctx.beginPath();
    ctx.ellipse(x, SAND_Y + 18 + (i % 4) * 9, 9 + (i % 3) * 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const kelpCount = g.spot === 1 ? KELP.length : g.spot === 2 ? 4 : 3;
  for (let i = 0; i < kelpCount; i++) {
    const x = KELP[i];
    const tall = 150 + (i % 3) * 55;
    ctx.strokeStyle = pal.dark > 0.4 ? '#2c5a44' : '#3f8a5f';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, SAND_Y + 8);
    ctx.quadraticCurveTo(x + Math.sin(g.t * 0.9 + i * 2) * 16, SAND_Y - tall * 0.55,
      x + Math.sin(g.t * 0.7 + i * 1.6) * 26, SAND_Y - tall);
    ctx.stroke();
    ctx.fillStyle = pal.dark > 0.4 ? '#357052' : '#55a874';
    for (let j = 1; j <= 4; j++) {
      const ly = SAND_Y - (tall / 4.4) * j;
      const lx = x + Math.sin(g.t * 0.8 + i * 2 + j) * 13;
      ctx.beginPath();
      ctx.ellipse(lx + (j % 2 ? 13 : -13), ly, 15, 5.5, (j % 2 ? -0.6 : 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const coralCount = g.spot === 2 ? CORAL.length : 2;
  for (let i = 0; i < coralCount; i++) {
    const x = CORAL[i];
    ctx.strokeStyle = i % 2 ? '#e87a8a' : '#f09a5a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const [dx, dy] of [[0, -38], [-16, -26], [16, -30], [-7, -48], [9, -52]]) {
      ctx.beginPath();
      ctx.moveTo(x, SAND_Y + 6);
      ctx.quadraticCurveTo(x + dx * 0.4, SAND_Y + dy * 0.6, x + dx, SAND_Y + dy);
      ctx.stroke();
    }
  }
  // Rising bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.2;
  for (const b of BUBBLES) {
    const rise = ((g.t * 0.045 + b.seed) % 1);
    const y = SAND_Y - rise * (SAND_Y - SURFACE_Y - 40);
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(g.t * 2 + b.seed * 9) * 5, y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Surface wave line, two strokes out of phase.
  for (const [amp, alpha, off] of [[3.2, 0.85, 0], [2, 0.4, 2.4]]) {
    ctx.strokeStyle = `rgba(235,250,255,${alpha})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const y = SURFACE_Y + Math.sin(x * 0.021 + g.t * 2.1 + off) * amp;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Ripples from splashes and struggling fish.
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(235,250,255,${0.65 * (1 - r.age / r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPierAndAngler(ctx, g, pal) {
  // Posts down into the water.
  ctx.fillStyle = '#5d4630';
  for (const x of [36, 150, 262, 322]) ctx.fillRect(x, DECK_Y, 15, 210);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const x of [36, 150, 262, 322]) ctx.fillRect(x, SURFACE_Y + 60, 15, 150);
  // Deck planks.
  ctx.fillStyle = '#8a6a48';
  ctx.fillRect(0, DECK_Y, PIER_X + 14, 15);
  ctx.fillStyle = '#77572f';
  for (let x = 8; x < PIER_X + 10; x += 34) ctx.fillRect(x, DECK_Y, 3, 15);
  ctx.fillStyle = 'rgba(255,230,190,0.35)';
  ctx.fillRect(0, DECK_Y, PIER_X + 14, 3);

  // Lantern posts: lit whenever the light is low.
  for (const x of [58, 306]) {
    ctx.fillStyle = '#4a3826';
    ctx.fillRect(x, DECK_Y - 96, 7, 96);
    ctx.fillRect(x - 9, DECK_Y - 108, 25, 6);
    const lit = pal.dark > 0.1;
    if (lit) {
      const glow = ctx.createRadialGradient(x + 3, DECK_Y - 88, 4, x + 3, DECK_Y - 88, 74);
      glow.addColorStop(0, 'rgba(255,205,110,0.75)');
      glow.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 74, DECK_Y - 162, 148, 148);
    }
    ctx.fillStyle = lit ? '#ffd76a' : '#c8d4d8';
    rr(ctx, x - 6, DECK_Y - 102, 19, 24, 4);
    ctx.fill();
    ctx.strokeStyle = '#4a3826';
    ctx.lineWidth = 2.4;
    rr(ctx, x - 6, DECK_Y - 102, 19, 24, 4);
    ctx.stroke();
  }

  // The creel bucket: fish tails poke out as it fills.
  const bx = 128; const by = DECK_Y;
  ctx.fillStyle = '#7d8a91';
  ctx.beginPath();
  ctx.moveTo(bx - 24, by - 34); ctx.lineTo(bx + 24, by - 34);
  ctx.lineTo(bx + 18, by); ctx.lineTo(bx - 18, by);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5f6d73';
  ctx.fillRect(bx - 26, by - 40, 52, 8);
  const tails = Math.min(4, g.creel.length);
  for (let i = 0; i < tails; i++) {
    const tx = bx - 14 + i * 10;
    const wag = Math.sin(g.t * 6 + i * 2) * 3;
    ctx.fillStyle = ['#b8d8e8', '#e8875a', '#d9b45c', '#8a5fb0'][i];
    ctx.beginPath();
    ctx.moveTo(tx, by - 36);
    ctx.lineTo(tx - 7 + wag, by - 56);
    ctx.lineTo(tx + 4, by - 48);
    ctx.lineTo(tx + 8 + wag, by - 57);
    ctx.closePath(); ctx.fill();
  }
  if (g.creel.length > 0) {
    ctx.fillStyle = '#fff7e0';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`×${g.creel.length}`, bx, by - 64);
  }

  // Miso the cat, supervising. Tail wags faster when a fish is on.
  const cx = 178; const cy = DECK_Y;
  const excitement = g.phase === 'fight' ? 9 : 2.4;
  ctx.strokeStyle = '#3c3a44';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy - 8);
  ctx.quadraticCurveTo(cx - 34, cy - 26, cx - 28 + Math.sin(g.t * excitement) * 7, cy - 46);
  ctx.stroke();
  ctx.fillStyle = '#45424e';
  ctx.beginPath(); ctx.ellipse(cx, cy - 16, 21, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 15, cy - 34, 12.5, 0, Math.PI * 2); ctx.fill();
  for (const dx of [-8, 7]) {
    ctx.beginPath();
    ctx.moveTo(cx + 15 + dx - 5, cy - 42);
    ctx.lineTo(cx + 15 + dx, cy - 55);
    ctx.lineTo(cx + 15 + dx + 6, cy - 41);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f2e58a';
  ctx.beginPath(); ctx.arc(cx + 20, cy - 36, 2.1, 0, Math.PI * 2); ctx.fill();

  drawAngler(ctx, g);
}

function drawAngler(ctx, g) {
  const x = ANGLER_X;
  const feet = DECK_Y;
  const lean = g.phase === 'fight' ? g.lean * 7 + g.rodBend * -6 : g.phase === 'charging' ? -g.charge * 9 : 0;
  const hipY = feet - 52;
  const shoulderX = x + 4 + lean;
  const shoulderY = feet - 104;
  // Boots and legs.
  ctx.strokeStyle = '#37424e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 12, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 18, feet - 4); ctx.stroke();
  ctx.fillStyle = '#26313b';
  ctx.fillRect(x - 22, feet - 8, 20, 8);
  ctx.fillRect(x + 10, feet - 8, 20, 8);
  // Coat.
  ctx.fillStyle = '#1f7a72';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 17, shoulderY);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY - 4, shoulderX + 16, hipY + 8);
  ctx.lineTo(shoulderX - 15, hipY + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(shoulderX - 15, hipY + 2, 32, 6);
  // Head, scarf, straw hat.
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(shoulderX + 3, shoulderY - 22, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f42';
  ctx.beginPath(); ctx.ellipse(shoulderX + 1, shoulderY - 6, 15, 7, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(shoulderX - 12, shoulderY - 4);
  ctx.quadraticCurveTo(shoulderX - 26, shoulderY + 16 + Math.sin(g.t * 2.4) * 3, shoulderX - 18, shoulderY + 30);
  ctx.lineTo(shoulderX - 4, shoulderY + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e3c878';
  ctx.beginPath(); ctx.ellipse(shoulderX + 3, shoulderY - 33, 26, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulderX + 2, shoulderY - 39, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26313b';
  ctx.beginPath(); ctx.arc(shoulderX + 12, shoulderY - 23, 2.2, 0, Math.PI * 2); ctx.fill();

  // Arms to the rod grip; the rod bends with charge and fight tension.
  const gripX = x + 44 + lean;
  const gripY = feet - 86;
  ctx.strokeStyle = '#1f7a72';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(shoulderX + 8, shoulderY + 8); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX + 2, shoulderY + 14); ctx.lineTo(gripX - 16, gripY + 12); ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();

  const bend = g.rodBend;
  const tipX = ROD_TIP.x + (g.phase === 'fight' ? g.lean * 16 : 0) - bend * 26;
  const tipY = ROD_TIP.y + bend * 52 - (g.phase === 'charging' ? g.charge * 16 : 0);
  const ctrlX = (gripX + tipX) / 2 + 10;
  const ctrlY = (gripY + tipY) / 2 - 30 + bend * 26;
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 18);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 18);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  g.rodTipNow = { x: tipX, y: tipY };
}

function drawLineAndBobber(ctx, g) {
  const tip = g.rodTipNow || ROD_TIP;
  let end = null;
  if (g.phase === 'fight' && g.fight) end = { x: g.fight.x + g.fight.length * 0.42, y: g.fight.y };
  else if (g.bobber) end = { x: g.bobber.x, y: g.bobber.y };
  if (!end) {
    // Idle: line dangles from the tip with the lure swinging.
    const sway = Math.sin(g.t * 1.8) * 8;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 14, tip.y + 52, tip.x + 8 + sway, tip.y + 96);
    ctx.stroke();
    ctx.fillStyle = '#e8b13c';
    ctx.beginPath(); ctx.ellipse(tip.x + 8 + sway, tip.y + 102, 5, 8, 0.4, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const taut = g.phase === 'fight' ? Math.min(1, g.fight.tension / 90) : 0.15;
  const sag = (1 - taut) * 46;
  ctx.strokeStyle = g.phase === 'fight' && g.fight.tension > 78
    ? 'rgba(255,120,110,0.95)' : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = g.phase === 'fight' ? 1.9 : 1.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.min(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  // Leader from bobber down to the lure.
  if (g.phase === 'waiting' && g.lure) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(g.bobber.x, g.bobber.y + 4);
    ctx.quadraticCurveTo(g.bobber.x + 7, (g.bobber.y + g.lure.y) / 2, g.lure.x, g.lure.y);
    ctx.stroke();
    const glow = { worm: '#c98a6a', shrimp: '#f29a8a', glow: '#8ef2e2' }[g.bait === 0 ? 'worm' : g.bait === 1 ? 'shrimp' : 'glow'];
    if (g.bait === 2) {
      const halo = ctx.createRadialGradient(g.lure.x, g.lure.y, 2, g.lure.x, g.lure.y, 34);
      halo.addColorStop(0, 'rgba(142,242,226,0.65)');
      halo.addColorStop(1, 'rgba(142,242,226,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(g.lure.x - 36, g.lure.y - 36, 72, 72);
    }
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.ellipse(g.lure.x, g.lure.y, 9, 5.5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8e2e8';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(g.lure.x + 7, g.lure.y + 3, 5, 0.4, 2.6); ctx.stroke();
  }
  // Bobber.
  if (g.bobber && g.phase !== 'fight') {
    const b = g.bobber;
    const bobY = b.landed ? SURFACE_Y + Math.sin(g.t * 2.6) * 2.6 + b.dip * 13 : b.y;
    ctx.save();
    ctx.translate(b.x, bobY);
    ctx.rotate(b.landed ? Math.sin(g.t * 2.2) * 0.14 : 0.6);
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d64550';
    ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-1.6, -22, 3.2, 13);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(0, -24, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (g.bite.stage === 'bite') {
      // The bite reads in the frame: a bold mark and a burst ring.
      ctx.fillStyle = '#ffd76a';
      ctx.strokeStyle = 'rgba(60,35,10,0.85)';
      ctx.lineWidth = 5;
      ctx.font = '900 54px Georgia, serif';
      ctx.textAlign = 'center';
      const pop = 1 + Math.sin(g.t * 18) * 0.08;
      ctx.save();
      ctx.translate(b.x, SURFACE_Y - 58);
      ctx.scale(pop, pop);
      ctx.strokeText('!', 0, 0);
      ctx.fillText('!', 0, 0);
      ctx.restore();
    } else if (g.bite.stage === 'nibble' && g.bobber.dip > 0.15) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('…', b.x, SURFACE_Y - 34);
    }
  }
}

function drawAim(ctx, g) {
  if (g.phase !== 'aim' && g.phase !== 'charging') return;
  const x = Math.min(g.aimX, maxCastX(g));
  const y = depthY(g.depth);
  const pulse = 1 + Math.sin(g.t * 4) * 0.12;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,215,106,0.95)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.ellipse(x, SURFACE_Y + 4, 34 * pulse, 9 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x, SURFACE_Y + 8); ctx.lineTo(x, y); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 11 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 17, y); ctx.lineTo(x - 6, y);
  ctx.moveTo(x + 6, y); ctx.lineTo(x + 17, y);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,247,224,0.95)';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  const metres = Math.round((x - PIER_X) / 46);
  const depthM = (1.2 + g.depth * 7.5).toFixed(1);
  ctx.fillText(`${metres} m out · lure ${depthM} m deep`, x, SURFACE_Y - 20);
  ctx.restore();
  if (g.phase === 'charging') {
    // Charge arc beside the angler.
    const cx = ANGLER_X + 6; const cy = DECK_Y - 168;
    ctx.lineWidth = 11;
    ctx.strokeStyle = 'rgba(10,25,38,0.55)';
    ctx.beginPath(); ctx.arc(cx, cy, 44, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
    ctx.strokeStyle = g.charge > 0.86 ? '#ff9a5a' : '#ffd76a';
    ctx.beginPath();
    ctx.arc(cx, cy, 44, Math.PI * 0.85, Math.PI * (0.85 + 1.3 * g.charge));
    ctx.stroke();
    ctx.fillStyle = '#fff7e0';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAST', cx, cy + 6);
  }
}

export function drawScene(ctx, g) {
  const pal = paletteAt(g.clock);
  ctx.save();
  if (g.shake > 0) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  drawSky(ctx, g, pal);
  drawWater(ctx, g, pal);

  // Ambient fish, dimmer the deeper and darker it gets.
  for (const f of g.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.length, g.t, {
      dir: f.dir, phase: f.phase, alpha: 0.82 - pal.dark * 0.25, wiggle: 0.13,
    });
  }
  if (g.interested && g.phase === 'waiting') {
    const f = g.interested;
    drawFish(ctx, f.species, f.x, f.y, f.length, g.t, {
      dir: f.dir, phase: f.phase, wiggle: g.bite.stage === 'bite' ? 0.3 : 0.16,
    });
  }
  if (g.phase === 'fight' && g.fight) {
    const f = g.fight;
    const telegraph = f.mood === 'telegraph';
    if (telegraph) {
      ctx.strokeStyle = `rgba(255,150,90,${0.55 + Math.sin(g.t * 16) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.length * 0.62, f.length * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFish(ctx, f.species, f.x, f.y, f.length, g.t, {
      dir: f.mood === 'surge' ? f.surgeDir : -1,
      phase: f.phase, wiggle: f.mood === 'surge' ? 0.42 : 0.24, hooked: true,
      tilt: f.mood === 'surge' ? f.surgeDir * 0.12 : -0.06,
    });
  }

  drawPierAndAngler(ctx, g, pal);
  drawLineAndBobber(ctx, g);
  drawAim(ctx, g);

  // Particles above everything in the scene.
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.kind === 'spark' ? (p.color || '#ffd76a') : 'rgba(225,246,255,0.95)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  return pal;
}

export { bandOf };
