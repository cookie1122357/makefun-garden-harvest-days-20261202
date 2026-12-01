// Harvest Days — the four staged scenes the screenshots are taken from.
// Each preset builds a complete farm state by hand (no clock, no randomness),
// so ?shot=sow|grow|harvest|winter renders the same picture on every load.
// The game never runs its live tick while a shot is staged: time is frozen.

import { createFarm } from './farm.js';

// A tiny deterministic pseudo-random source, so snowflake positions are fixed.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function plant(farm, bedIndex, seedId, progress, water = 0) {
  const bed = farm.beds[bedIndex];
  bed.seed = seedId;
  bed.progress = progress;
  bed.water = water;
}

function snowflakes(count, seed) {
  const rand = mulberry32(seed);
  return Array.from({ length: count }, () => ({
    type: 'snow',
    x: 40 + rand() * 1200,
    y: 90 + rand() * 640,
    size: 2 + rand() * 3,
    vx: 0,
    vy: 0,
    life: Infinity,
  }));
}

function droplets(points) {
  return points.map(([x, y]) => ({ type: 'drop', x, y, size: 3, vx: 0, vy: 0, life: Infinity }));
}

// Returns { farm, particles, mouse, sellPulse } for one staged scene.
export function buildShotState(shot) {
  const farm = createFarm();
  const state = { farm, particles: [], mouse: { x: 0, y: 0, inside: false }, sellPulse: false };

  if (shot === 'sow') {
    // Spring morning, sowing in progress: four beds planted, the can in hand.
    farm.seasonIndex = 0;
    farm.day = 2;
    farm.coins = 20;
    farm.selectedSeed = 'carrot';
    farm.tool = 'can';
    farm.message = 'Spring! Sow carrots, water them, and watch them sprout.';
    plant(farm, 0, 'carrot', 0.28, 0.7);
    plant(farm, 1, 'tomato', 0.05, 0.5);
    plant(farm, 2, 'carrot', 0.3, 0.8);
    plant(farm, 5, 'pumpkin', 0.02, 0.4);
    state.mouse = { x: 480, y: 250, inside: true };
    state.particles = droplets([[512, 268], [520, 282], [506, 296], [524, 308]]);
    return state;
  }

  if (shot === 'grow') {
    // Summer, mid-growth: one bed at each stage — sprout, bush, flowering.
    farm.seasonIndex = 1;
    farm.day = 5;
    farm.coins = 14;
    farm.selectedSeed = 'tomato';
    farm.tool = 'can';
    farm.message = 'Summer sun! Keep the soil wet and everything grows fast.';
    plant(farm, 0, 'carrot', 0.35, 0.9);
    plant(farm, 1, 'tomato', 0.62, 0.8);
    plant(farm, 2, 'pumpkin', 0.85, 0.6);
    plant(farm, 4, 'carrot', 0.2, 0.7);
    plant(farm, 5, 'tomato', 0.45, 0.9);
    plant(farm, 6, 'pumpkin', 0.55, 0.5);
    plant(farm, 9, 'carrot', 0.7, 0.8);
    state.mouse = { x: 300, y: 380, inside: true };
    state.particles = droplets([[330, 396], [338, 410], [324, 424], [342, 436], [318, 448]]);
    return state;
  }

  if (shot === 'harvest') {
    // Autumn, harvest time: most beds golden and ripe, basket full, sell glowing.
    farm.seasonIndex = 2;
    farm.day = 8;
    farm.coins = 38;
    farm.inventory = { carrot: 4, tomato: 2, pumpkin: 1 };
    farm.selectedSeed = 'pumpkin';
    farm.tool = 'seed';
    farm.message = 'Autumn harvest! Click a golden crop to pick it, then sell the basket.';
    plant(farm, 0, 'carrot', 1, 0);
    plant(farm, 1, 'tomato', 1, 0);
    plant(farm, 2, 'pumpkin', 1, 0);
    plant(farm, 4, 'carrot', 1, 0);
    plant(farm, 5, 'tomato', 0.92, 0.3);
    plant(farm, 6, 'pumpkin', 1, 0);
    plant(farm, 8, 'carrot', 1, 0);
    plant(farm, 9, 'tomato', 0.78, 0.4);
    state.mouse = { x: 130, y: 160, inside: true };
    state.sellPulse = true;
    state.particles = [
      { type: 'spark', x: 130, y: 140, size: 8, vx: 0, vy: 0, life: Infinity },
      { type: 'spark', x: 310, y: 150, size: 8, vx: 0, vy: 0, life: Infinity },
      { type: 'spark', x: 480, y: 145, size: 8, vx: 0, vy: 0, life: Infinity },
    ];
    return state;
  }

  // 'winter' (and any unknown value): snow, empty beds, two seeds frozen out.
  farm.seasonIndex = 3;
  farm.day = 4;
  farm.coins = 56;
  farm.inventory = { carrot: 3, tomato: 1, pumpkin: 2 };
  farm.selectedSeed = 'carrot';
  farm.tool = 'seed';
  farm.message = 'Winter! Tomato and pumpkin cannot be sown — hardy carrots still grow.';
  plant(farm, 0, 'carrot', 0.5, 0.6);
  plant(farm, 5, 'carrot', 0.3, 0.5);
  state.mouse = { x: 700, y: 600, inside: true };
  state.particles = snowflakes(46, 20261202);
  return state;
}
