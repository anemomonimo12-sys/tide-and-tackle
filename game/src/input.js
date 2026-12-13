// input.js — keyboard and mouse, one verb per phase: hold-and-release casts,
// a press hooks, hold-and-release reels. Buttons (ui.js) get first claim on
// every click so panels never cast by accident.

import { W, H, say } from './state.js';
import { beginCharge, releaseCast, tryHook } from './fishing.js';
import { handleAction } from './ui.js';
import { ensureAudio } from './audio.js';

export function createInput(g, canvas) {
  const input = { reelHeld: false, keys: new Set() };
  g.mouse = { x: W / 2, y: H / 2 };

  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height),
    };
  };

  const press = () => {
    ensureAudio();
    if (g.overlay || g.phase === 'catch' || g.phase === 'dayend') return;
    if (g.phase === 'aim') beginCharge(g);
    else if (g.phase === 'waiting') tryHook(g);
    else if (g.phase === 'fight') input.reelHeld = true;
  };
  const release = () => {
    if (g.phase === 'charging') releaseCast(g);
    input.reelHeld = false;
  };

  canvas.addEventListener('pointermove', (event) => {
    g.mouse = toGame(event);
    if (g.phase === 'aim' || g.phase === 'charging') {
      g.aimX = Math.max(430, Math.min(1210, g.mouse.x));
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    g.mouse = toGame(event);
    ensureAudio();
    const hit = [...g.buttons].reverse().find((b) =>
      g.mouse.x >= b.x && g.mouse.x <= b.x + b.w && g.mouse.y >= b.y && g.mouse.y <= b.y + b.h);
    if (hit) { handleAction(g, hit.action); return; }
    press();
  });
  window.addEventListener('pointerup', release);

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    input.keys.add(key);
    ensureAudio();
    if (key === 'escape') { g.overlay = null; return; }
    if (key === 'l') { handleAction(g, g.overlay === 'log' ? 'close' : 'log'); return; }
    if (key === 'b') { handleAction(g, g.overlay === 'shop' ? 'close' : 'shop'); return; }
    if (g.overlay) return;
    if (key === ' ' || key === 'spacebar') press();
    else if (key === '1' || key === '2' || key === '3') handleAction(g, `spot:${Number(key) - 1}`);
    else if (key === 'q') handleAction(g, `bait:${(g.bait + 2) % 3}`);
    else if (key === 'e') handleAction(g, `bait:${(g.bait + 1) % 3}`);
    else if (key === 'enter') {
      if (g.phase === 'catch') handleAction(g, 'keep');
      else if (g.phase === 'dayend') handleAction(g, 'nextday');
    } else if (key === 'r' && g.phase === 'catch') handleAction(g, 'release');
    else if (key === 'm') {
      g.muted = !g.muted;
      say(g, g.muted ? 'Sound off. Just the water.' : 'Sound on.');
    }
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    input.keys.delete(key);
    if (key === ' ' || key === 'spacebar') release();
  });

  // Held keys that steer continuously: lure depth and rod lean.
  input.poll = (dt) => {
    const up = input.keys.has('w') || input.keys.has('arrowup');
    const down = input.keys.has('s') || input.keys.has('arrowdown');
    if (up) g.depth = Math.max(0.02, g.depth - dt * 0.55);
    if (down) g.depth = Math.min(0.98, g.depth + dt * 0.55);
    const left = input.keys.has('a') || input.keys.has('arrowleft');
    const right = input.keys.has('d') || input.keys.has('arrowright');
    g.lean = left ? -1 : right ? 1 : 0;
    if ((g.phase === 'aim') && left) g.aimX = Math.max(430, g.aimX - dt * 420);
    if ((g.phase === 'aim') && right) g.aimX = Math.min(1210, g.aimX + dt * 420);
  };
  return input;
}
