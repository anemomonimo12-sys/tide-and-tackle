// species.js — the cove's catalogue: twelve original fish, three spots, baits and gear.
// Every species carries its own silhouette recipe (shape, pattern, palette) so the
// fish-art renderer can draw it recognisably, plus where and when it feeds.

export const SPECIES = [
  { id: 'sprat', name: 'Lantern Sprat', rarity: 1, shape: 'slim', pattern: 'stripe',
    body: '#b8d8e8', belly: '#eef7fa', fin: '#7fb2c9', accent: '#ffd76a',
    kg: [0.08, 0.35], cm: [12, 22], value: 6, strength: 0.25, depth: [0.05, 0.4],
    spots: { pier: 5, kelp: 3, reef: 1 }, times: { dawn: 3, morning: 4, noon: 3, golden: 3, dusk: 4, night: 2 },
    bait: { worm: 3, shrimp: 2, glow: 1 }, blurb: 'A silver flicker that follows lantern light.' },
  { id: 'mullet', name: 'Pearl Mullet', rarity: 1, shape: 'round', pattern: 'scales',
    body: '#9fc6b8', belly: '#e8f3ec', fin: '#6f9a8c', accent: '#ffffff',
    kg: [0.3, 1.1], cm: [24, 42], value: 11, strength: 0.4, depth: [0.1, 0.5],
    spots: { pier: 4, kelp: 4, reef: 1 }, times: { dawn: 2, morning: 5, noon: 5, golden: 3, dusk: 2, night: 1 },
    bait: { worm: 4, shrimp: 2, glow: 1 }, blurb: 'Grazes the pier shadows at breakfast time.' },
  { id: 'perch', name: 'Emberfin Perch', rarity: 2, shape: 'deep', pattern: 'bars',
    body: '#e8875a', belly: '#fbe3c2', fin: '#c24e33', accent: '#7a2d1d',
    kg: [0.4, 1.6], cm: [26, 48], value: 18, strength: 0.55, depth: [0.25, 0.65],
    spots: { pier: 3, kelp: 5, reef: 2 }, times: { dawn: 4, morning: 3, noon: 2, golden: 5, dusk: 4, night: 1 },
    bait: { worm: 3, shrimp: 4, glow: 2 }, blurb: 'Burns orange when the sun touches the water.' },
  { id: 'bream', name: 'Brass Bream', rarity: 2, shape: 'deep', pattern: 'scales',
    body: '#d9b45c', belly: '#f6e7bb', fin: '#a97f34', accent: '#6e521f',
    kg: [0.5, 2.2], cm: [28, 52], value: 22, strength: 0.6, depth: [0.35, 0.75],
    spots: { pier: 2, kelp: 4, reef: 4 }, times: { dawn: 2, morning: 4, noon: 5, golden: 3, dusk: 2, night: 1 },
    bait: { worm: 2, shrimp: 5, glow: 1 }, blurb: 'Heavy as a coin purse, and worth about one.' },
  { id: 'darter', name: 'Kelp Darter', rarity: 2, shape: 'slim', pattern: 'spots',
    body: '#5fae7a', belly: '#dff0d8', fin: '#35734c', accent: '#f2e58a',
    kg: [0.2, 0.8], cm: [22, 40], value: 20, strength: 0.7, depth: [0.2, 0.6],
    spots: { pier: 1, kelp: 6, reef: 2 }, times: { dawn: 3, morning: 5, noon: 3, golden: 4, dusk: 3, night: 1 },
    bait: { worm: 2, shrimp: 3, glow: 4 }, blurb: 'Threads the kelp faster than the eye follows.' },
  { id: 'mackerel', name: 'Dusk Mackerel', rarity: 3, shape: 'slim', pattern: 'bars',
    body: '#4a7fb5', belly: '#dbeaf6', fin: '#2d557e', accent: '#16324e',
    kg: [0.6, 2.4], cm: [38, 68], value: 34, strength: 0.85, depth: [0.15, 0.55],
    spots: { pier: 2, kelp: 3, reef: 5 }, times: { dawn: 3, morning: 2, noon: 1, golden: 5, dusk: 6, night: 2 },
    bait: { worm: 1, shrimp: 4, glow: 5 }, blurb: 'Runs the evening tide in blue-black schools.' },
  { id: 'snapper', name: 'Violet Snapper', rarity: 3, shape: 'deep', pattern: 'stripe',
    body: '#8a5fb0', belly: '#e6d4f2', fin: '#5f3a82', accent: '#ffd76a',
    kg: [0.8, 3.4], cm: [40, 74], value: 46, strength: 1.0, depth: [0.45, 0.85],
    spots: { pier: 1, kelp: 3, reef: 6 }, times: { dawn: 2, morning: 2, noon: 2, golden: 4, dusk: 6, night: 4 },
    bait: { worm: 1, shrimp: 5, glow: 4 }, blurb: 'A violet shadow that owns the reef at dusk.' },
  { id: 'lanternfish', name: 'Reef Lanternfish', rarity: 3, shape: 'round', pattern: 'glowdots',
    body: '#33506e', belly: '#7d9db8', fin: '#22384f', accent: '#8ef2e2',
    kg: [0.3, 1.2], cm: [26, 46], value: 42, strength: 0.65, depth: [0.55, 0.95],
    spots: { pier: 0, kelp: 2, reef: 6 }, times: { dawn: 1, morning: 1, noon: 0, golden: 2, dusk: 5, night: 7 },
    bait: { worm: 0, shrimp: 2, glow: 7 }, blurb: 'Carries its own small green lamps.' },
  { id: 'sunscale', name: 'Sunscale', rarity: 4, shape: 'round', pattern: 'scales',
    body: '#f2a541', belly: '#fdeec9', fin: '#d96f26', accent: '#fff3b0',
    kg: [1.2, 4.2], cm: [46, 82], value: 78, strength: 1.15, depth: [0.3, 0.7],
    spots: { pier: 1, kelp: 3, reef: 4 }, times: { dawn: 6, morning: 3, noon: 2, golden: 6, dusk: 2, night: 0 },
    bait: { worm: 2, shrimp: 4, glow: 3 }, blurb: 'Only feeds while the light is turning gold.' },
  { id: 'eel', name: 'Ghost Eel', rarity: 4, shape: 'eel', pattern: 'spots',
    body: '#cfd8dc', belly: '#f4f8f9', fin: '#93a7ad', accent: '#5b7a82',
    kg: [0.7, 2.8], cm: [70, 130], value: 88, strength: 1.25, depth: [0.6, 1.0],
    spots: { pier: 1, kelp: 3, reef: 5 }, times: { dawn: 0, morning: 0, noon: 0, golden: 1, dusk: 4, night: 8 },
    bait: { worm: 1, shrimp: 3, glow: 6 }, blurb: 'A pale ribbon the night lets go of, briefly.' },
  { id: 'koi', name: 'Glassfin Koi', rarity: 5, shape: 'round', pattern: 'patches',
    body: '#f6f1e7', belly: '#ffffff', fin: '#e8b4b8', accent: '#d64550',
    kg: [1.5, 5.0], cm: [52, 88], value: 150, strength: 1.1, depth: [0.2, 0.6],
    spots: { pier: 2, kelp: 3, reef: 2 }, times: { dawn: 4, morning: 2, noon: 1, golden: 4, dusk: 3, night: 1 },
    bait: { worm: 3, shrimp: 3, glow: 3 }, blurb: 'Nobody admits to releasing it. Everybody wants it.' },
  { id: 'captain', name: 'Old Captain', rarity: 5, shape: 'deep', pattern: 'bars',
    body: '#546e5a', belly: '#cfe0cd', fin: '#33473a', accent: '#e8d28a',
    kg: [4.0, 11.0], cm: [80, 132], value: 240, strength: 1.7, depth: [0.65, 1.0],
    spots: { pier: 0, kelp: 1, reef: 6 }, times: { dawn: 2, morning: 1, noon: 0, golden: 3, dusk: 5, night: 4 },
    bait: { worm: 0, shrimp: 4, glow: 5 }, blurb: 'The reef grouper every lantern story ends with.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

export const SPOTS = [
  { id: 'pier', name: 'Lantern Pier', hint: 'Shallow · sprat & mullet', depthBand: [0.05, 0.55] },
  { id: 'kelp', name: 'Kelp Beds', hint: 'Mid-water · perch & darters', depthBand: [0.2, 0.8] },
  { id: 'reef', name: 'Moon Reef', hint: 'Deep · snapper & legends', depthBand: [0.45, 1.0] },
];

export const BAITS = [
  { id: 'worm', name: 'Sandworm', price: 0, hint: 'Free · honest shallow bait' },
  { id: 'shrimp', name: 'Brine Shrimp', price: 5, hint: '5c · reef fish love it' },
  { id: 'glow', name: 'Glow Minnow', price: 14, hint: '14c · dusk & night magic' },
];

// Gear tiers: each track is bought in order; stats feed cast reach, reel speed
// and the tension the line can hold before it sings and snaps.
export const GEAR = [
  { track: 'rod', tier: 1, name: 'Bamboo Reach Rod', price: 120, hint: '+cast reach, +reel speed' },
  { track: 'rod', tier: 2, name: 'Carbon Lantern Rod', price: 350, hint: 'Long casts, fast confident reel' },
  { track: 'line', tier: 1, name: 'Braided Line', price: 90, hint: 'Holds far more tension' },
  { track: 'line', tier: 2, name: 'Silksteel Line', price: 260, hint: 'Nearly unbreakable in kind hands' },
  { track: 'charm', tier: 1, name: 'Lantern Charm', price: 80, hint: 'Bites come sooner after dark' },
];

export const ROD_STATS = [
  { name: 'Driftwood Rod', reach: 0.82, reel: 1.0 },
  { name: 'Bamboo Reach Rod', reach: 0.94, reel: 1.18 },
  { name: 'Carbon Lantern Rod', reach: 1.0, reel: 1.38 },
];
export const LINE_STATS = [
  { name: 'Hemp Line', tensionCap: 100 },
  { name: 'Braided Line', tensionCap: 128 },
  { name: 'Silksteel Line', tensionCap: 160 },
];

export const TIME_BANDS = ['dawn', 'morning', 'noon', 'golden', 'dusk', 'night'];
export function timeBand(clockMin) {
  if (clockMin < 450) return 'dawn';
  if (clockMin < 660) return 'morning';
  if (clockMin < 900) return 'noon';
  if (clockMin < 1050) return 'golden';
  if (clockMin < 1170) return 'dusk';
  return 'night';
}
export const BAND_LABEL = {
  dawn: 'Dawn', morning: 'Morning', noon: 'Midday',
  golden: 'Golden hour', dusk: 'Dusk', night: 'Night',
};
