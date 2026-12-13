// audio.js — tiny WebAudio synth: splashes, nibble plucks, the bite bell,
// reel clicks and a small catch arpeggio. No files, everything is oscillators
// and filtered noise, started lazily on the first input (browser rule).

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.18, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.2, freq = 900, q = 0.8, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.28, { gain: 0.1, freq: 1600, q: 2 }); tone(620, 0.22, { gain: 0.05, slide: -320 }); },
  splash(big = false) {
    noiseBurst(big ? 0.5 : 0.3, { gain: big ? 0.3 : 0.16, freq: big ? 700 : 950 });
    tone(big ? 180 : 260, 0.25, { gain: 0.08, slide: -120 });
  },
  nibble() { tone(880, 0.09, { type: 'triangle', gain: 0.1 }); },
  bite() { tone(1320, 0.16, { type: 'triangle', gain: 0.2 }); tone(1760, 0.22, { type: 'triangle', gain: 0.16, delay: 0.07 }); },
  hook() { tone(520, 0.18, { type: 'square', gain: 0.07, slide: 420 }); noiseBurst(0.2, { gain: 0.12, freq: 1200 }); },
  reelClick() { tone(2100, 0.03, { type: 'square', gain: 0.035 }); },
  strain() { tone(140, 0.3, { type: 'sawtooth', gain: 0.05, slide: 60 }); },
  snap() { noiseBurst(0.16, { gain: 0.3, freq: 2600, q: 3 }); tone(900, 0.3, { gain: 0.12, slide: -700 }); },
  slip() { tone(700, 0.35, { type: 'triangle', gain: 0.12, slide: -420 }); },
  catchFanfare(rare = 1) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.16, delay: i * 0.09 }));
    if (rare >= 4) [1319, 1568].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.14, delay: 0.38 + i * 0.12 }));
  },
  coin() { tone(1568, 0.1, { type: 'square', gain: 0.06 }); tone(2093, 0.22, { type: 'square', gain: 0.06, delay: 0.06 }); },
  buy() { tone(784, 0.12, { type: 'triangle', gain: 0.14 }); tone(1047, 0.2, { type: 'triangle', gain: 0.14, delay: 0.08 }); },
  denied() { tone(220, 0.18, { type: 'square', gain: 0.06 }); },
  page() { noiseBurst(0.12, { gain: 0.06, freq: 2400, q: 1.5 }); },
};
