// main.js — boot and the frame loop. Fixed logical stage (1280×720), delta
// clamped so a background tab never teleports a fish, status line kept in
// sync for screen readers.

import { createGame, say } from './state.js';
import { stockAmbient, updateFishing } from './fishing.js';
import { drawScene } from './render.js';
import { drawUi } from './ui.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const g = createGame(seed);
const input = createInput(g, canvas);

const shot = params.get('shot');
if (shot) {
  stageShot(g, shot);
} else {
  stockAmbient(g);
  say(g, 'Golden hour at Lantern Cove. Aim with the mouse, hold SPACE to cast.', 5);
}

let last = performance.now();
let lastStatus = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!g.frozen) {
    g.t += dt;
    input.poll(dt);
    updateFishing(g, dt, input);
    if (g.messageTimer > 0) g.messageTimer -= dt;
    if (g.toastTimer > 0) g.toastTimer -= dt;
  }
  drawScene(ctx, g);
  drawUi(g, ctx);
  const status = g.message || '';
  if (status !== lastStatus) {
    lastStatus = status;
    statusEl.textContent = status;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
