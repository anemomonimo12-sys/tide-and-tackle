// fish-art.js — every species drawn from its recipe: silhouette shape, pattern
// and palette, with a swimming tail-beat. Used for ambient fish, the hooked
// fish, the catch card and the log book, so a fish always looks like itself.

function bodyPath(ctx, shape, L, Hh) {
  // Fish faces +x, centred on origin. L = half length, Hh = half height.
  ctx.beginPath();
  if (shape === 'eel') {
    ctx.moveTo(L, 0);
    ctx.bezierCurveTo(L * 0.4, -Hh, -L * 0.5, -Hh * 0.8, -L, -Hh * 0.25);
    ctx.bezierCurveTo(-L * 0.5, Hh * 0.8, L * 0.4, Hh, L, 0);
  } else if (shape === 'deep') {
    ctx.moveTo(L, 0);
    ctx.bezierCurveTo(L * 0.55, -Hh * 1.15, -L * 0.45, -Hh * 1.05, -L * 0.82, -Hh * 0.3);
    ctx.bezierCurveTo(-L * 0.45, Hh * 1.05, L * 0.55, Hh * 1.1, L, 0);
  } else if (shape === 'round') {
    ctx.moveTo(L, 0);
    ctx.bezierCurveTo(L * 0.6, -Hh, -L * 0.55, -Hh * 0.92, -L * 0.85, -Hh * 0.22);
    ctx.bezierCurveTo(-L * 0.55, Hh * 0.92, L * 0.6, Hh, L, 0);
  } else { // slim
    ctx.moveTo(L, 0);
    ctx.bezierCurveTo(L * 0.45, -Hh * 0.8, -L * 0.6, -Hh * 0.7, -L * 0.9, -Hh * 0.16);
    ctx.bezierCurveTo(-L * 0.6, Hh * 0.7, L * 0.45, Hh * 0.8, L, 0);
  }
  ctx.closePath();
}

function drawPattern(ctx, sp, L, Hh, silhouette) {
  if (silhouette) return;
  ctx.save();
  bodyPath(ctx, sp.shape, L, Hh);
  ctx.clip();
  ctx.fillStyle = sp.accent;
  if (sp.pattern === 'bars') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const x = L * 0.55 - i * L * 0.34;
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.09, Hh * 1.2, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'stripe') {
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-L, -Hh * 0.16, L * 2, Hh * 0.34);
    ctx.globalAlpha = 0.35;
    ctx.fillRect(-L, Hh * 0.34, L * 2, Hh * 0.16);
  } else if (sp.pattern === 'spots') {
    ctx.globalAlpha = 0.7;
    const spots = [[0.5, -0.3], [0.15, 0.25], [-0.2, -0.35], [-0.5, 0.15], [0.32, 0.42], [-0.38, -0.05]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(sx * L, sy * Hh, Hh * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = sp.accent;
    ctx.lineWidth = Math.max(1, Hh * 0.07);
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 6; col++) {
        ctx.beginPath();
        ctx.arc(L * 0.62 - col * L * 0.3 + (row % 2) * L * 0.14, row * Hh * 0.42, Hh * 0.3, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'glowdots') {
    ctx.shadowColor = sp.accent;
    ctx.shadowBlur = Hh * 0.5;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(L * 0.6 - i * L * 0.26, Hh * 0.42, Hh * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  } else if (sp.pattern === 'patches') {
    ctx.globalAlpha = 0.9;
    const patches = [[0.42, -0.28, 0.34], [-0.08, 0.3, 0.42], [-0.55, -0.2, 0.3]];
    for (const [sx, sy, sr] of patches) {
      ctx.beginPath();
      ctx.ellipse(sx * L, sy * Hh, L * sr * 0.6, Hh * sr, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Draw one fish. opts: {dir, wiggle (radians of tail beat), silhouette, alpha, flip}
export function drawFish(ctx, sp, x, y, length, t, opts = {}) {
  const dir = opts.dir ?? 1;
  const L = length / 2;
  const Hh = length * (sp.shape === 'deep' ? 0.21 : sp.shape === 'eel' ? 0.075 : sp.shape === 'round' ? 0.17 : 0.125);
  const beat = Math.sin(t * 7 + (opts.phase || 0)) * (opts.wiggle ?? 0.16);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, opts.flip ? -1 : 1);
  ctx.rotate(beat * 0.25 + (opts.tilt || 0));
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const body = opts.silhouette ? '#1d3448' : sp.body;
  const fin = opts.silhouette ? '#16283a' : sp.fin;

  // Tail fin, swinging with the beat.
  ctx.save();
  ctx.translate(-L * 0.82, 0);
  ctx.rotate(beat);
  ctx.fillStyle = fin;
  ctx.beginPath();
  const tailH = sp.shape === 'eel' ? Hh * 0.85 : Hh * 1.12;
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.3, -tailH * 0.72, -L * 0.44, -tailH);
  ctx.quadraticCurveTo(-L * 0.3, -tailH * 0.28, -L * 0.26, 0);
  ctx.quadraticCurveTo(-L * 0.3, tailH * 0.28, -L * 0.44, tailH);
  ctx.quadraticCurveTo(-L * 0.3, tailH * 0.72, 0, 0);
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.32, -Hh * 0.82);
  ctx.quadraticCurveTo(-L * 0.05, -Hh * (sp.shape === 'deep' ? 1.55 : 1.35), -L * 0.48, -Hh * 0.72);
  ctx.quadraticCurveTo(-L * 0.05, -Hh * 0.95, L * 0.32, -Hh * 0.82);
  ctx.fill();

  // Body with a soft top-to-belly gradient.
  bodyPath(ctx, sp.shape, L, Hh);
  if (opts.silhouette) {
    ctx.fillStyle = body;
  } else {
    const grad = ctx.createLinearGradient(0, -Hh, 0, Hh);
    grad.addColorStop(0, sp.body);
    grad.addColorStop(0.62, sp.body);
    grad.addColorStop(1, sp.belly);
    ctx.fillStyle = grad;
  }
  ctx.fill();
  drawPattern(ctx, sp, L, Hh, opts.silhouette);

  // Pectoral fin, paddling.
  ctx.save();
  ctx.translate(L * 0.28, Hh * 0.32);
  ctx.rotate(0.5 + Math.sin(t * 9 + (opts.phase || 0)) * 0.35);
  ctx.fillStyle = fin;
  ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.ellipse(-L * 0.1, 0, L * 0.14, Hh * 0.22, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!opts.silhouette) {
    // Gill curve and a bright eye.
    ctx.strokeStyle = 'rgba(20,40,55,0.35)';
    ctx.lineWidth = Math.max(1, Hh * 0.08);
    ctx.beginPath();
    ctx.arc(L * 0.52, 0, Hh * 0.78, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10222f';
    ctx.beginPath();
    ctx.arc(L * 0.72, -Hh * 0.28, Math.max(1.6, Hh * 0.17), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(L * 0.72 + Hh * 0.06, -Hh * 0.36, Math.max(0.8, Hh * 0.07), 0, Math.PI * 2);
    ctx.fill();
    // Mouth, slightly open when hooked.
    ctx.strokeStyle = 'rgba(20,40,55,0.5)';
    ctx.beginPath();
    ctx.arc(L * 0.94, Hh * 0.12, Hh * (opts.hooked ? 0.3 : 0.16), 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

// A small leaping arc pose helper: position along a parabola between two points.
export function leapPoint(a, b, k, height) {
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * height,
  };
}
