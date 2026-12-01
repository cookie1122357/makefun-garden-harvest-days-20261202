// Harvest Days — boot, input and the frame loop. It wires farm.js (rules) to
// ui.js (drawing) and freezes time whenever a ?shot= scene is staged.

import { CANVAS_HEIGHT, CANVAS_WIDTH, SEEDS } from './config.js';
import { bedRect, createFarm, harvestBed, sellHarvest, sowBed, tickFarm, waterBed } from './farm.js';
import { buildShotState } from './shots.js';
import {
  canButtonRect, drawBackdrop, drawBeds, drawCursor, drawHintBar, drawParticles,
  drawSeedBar, drawSidePanel, drawTopBar, pointInRect, seedCardRect, sellButtonRect,
} from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

// Live play starts fresh; a staged shot builds its scene by hand and never ticks.
const staged = shot ? buildShotState(shot) : null;
const farm = staged ? staged.farm : createFarm();
const mouse = staged ? staged.mouse : { x: 0, y: 0, inside: false };
let particles = staged ? staged.particles : [];
let sellPulse = staged ? staged.sellPulse : false;
let hoverBed = -1;

function toCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

function spawnDroplets(x, y) {
  for (let i = 0; i < 8; i += 1) {
    particles.push({
      type: 'drop',
      x: x + 20 + (Math.random() - 0.5) * 40,
      y: y + 10 + Math.random() * 30,
      size: 3,
      vx: (Math.random() - 0.5) * 20,
      vy: 40 + Math.random() * 40,
      life: 0.6,
    });
  }
}

function spawnSparks(x, y) {
  for (let i = 0; i < 6; i += 1) {
    particles.push({
      type: 'spark',
      x: x + (Math.random() - 0.5) * 90,
      y: y + (Math.random() - 0.5) * 50,
      size: 8,
      vx: 0,
      vy: -14,
      life: 0.8,
    });
  }
}

function updateParticles(dt) {
  particles = particles.filter((p) => p.life === Infinity || (p.life -= dt) > 0);
  for (const p of particles) {
    if (p.life === Infinity) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  // Gentle snowfall drifts in live winter play.
  if (!staged && farm.seasonIndex % 4 === 3 && Math.random() < dt * 6) {
    particles.push({ type: 'snow', x: Math.random() * CANVAS_WIDTH, y: 80, size: 2 + Math.random() * 3, vx: -8, vy: 26, life: 9 });
  }
}

function handleBedClick(index, pos) {
  const bed = farm.beds[index];
  if (!bed) return;
  if (!bed.seed) {
    if (farm.tool === 'can') {
      farm.message = 'Empty bed — pick a seed first, then sow it here.';
      return;
    }
    const result = sowBed(farm, index, farm.selectedSeed);
    if (!result.ok) farm.message = result.why;
    return;
  }
  if (bed.progress >= 1) {
    const before = { ...farm.inventory };
    const result = harvestBed(farm, index);
    if (result.ok) spawnSparks(pos.x, pos.y);
    else farm.message = result.why;
    void before;
    return;
  }
  if (farm.tool === 'can') {
    const result = waterBed(farm, index);
    if (result.ok) spawnDroplets(pos.x, pos.y);
    else farm.message = result.why;
    return;
  }
  farm.message = 'Still growing — grab the watering can (C) and water it.';
}

canvas.addEventListener('mousemove', (event) => {
  const pos = toCanvasCoords(event);
  mouse.x = pos.x;
  mouse.y = pos.y;
  mouse.inside = true;
  hoverBed = -1;
  farm.beds.forEach((_, i) => {
    if (pointInRect(pos.x, pos.y, bedRect(i))) hoverBed = i;
  });
});

canvas.addEventListener('mouseleave', () => {
  mouse.inside = false;
  hoverBed = -1;
});

canvas.addEventListener('click', (event) => {
  if (staged) return; // Staged scenes are for looking, not playing.
  const pos = toCanvasCoords(event);
  // Seed cards.
  for (let i = 0; i < SEEDS.length; i += 1) {
    if (pointInRect(pos.x, pos.y, seedCardRect(i))) {
      farm.selectedSeed = SEEDS[i].id;
      farm.tool = 'seed';
      farm.message = `${SEEDS[i].name} picked — click an empty bed to sow it.`;
      return;
    }
  }
  if (pointInRect(pos.x, pos.y, canButtonRect())) {
    farm.tool = farm.tool === 'can' ? 'seed' : 'can';
    farm.message = farm.tool === 'can' ? 'Watering can in hand — click a planted bed.' : 'Seed pouch in hand.';
    return;
  }
  if (pointInRect(pos.x, pos.y, sellButtonRect())) {
    const result = sellHarvest(farm);
    if (!result.ok) farm.message = result.why;
    return;
  }
  for (let i = 0; i < farm.beds.length; i += 1) {
    if (pointInRect(pos.x, pos.y, bedRect(i))) {
      handleBedClick(i, pos);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  if (staged) return;
  if (event.key >= '1' && event.key <= '3') {
    farm.selectedSeed = SEEDS[Number(event.key) - 1].id;
    farm.tool = 'seed';
  } else if (event.key === 'c' || event.key === 'C') {
    farm.tool = farm.tool === 'can' ? 'seed' : 'can';
  } else if (event.key === 'x' || event.key === 'X') {
    const result = sellHarvest(farm);
    if (!result.ok) farm.message = result.why;
  }
});

// Debug handle for local play-testing (harmless in the shipped game).
window.__harvestDays = {
  getState: () => ({
    coins: farm.coins,
    inventory: { ...farm.inventory },
    season: farm.seasonIndex,
    day: farm.day,
    selectedSeed: farm.selectedSeed,
    tool: farm.tool,
    message: farm.message,
    beds: farm.beds.map((b) => ({ seed: b.seed, progress: Math.round(b.progress * 100) / 100, water: Math.round(b.water * 100) / 100 })),
  }),
};

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!staged) {
    tickFarm(farm, dt * 1000);
    updateParticles(dt);
    sellPulse = Object.values(farm.inventory).some((n) => n > 0);
  }
  drawBackdrop(ctx, farm);
  drawBeds(ctx, farm, hoverBed);
  drawSeedBar(ctx, farm);
  drawSidePanel(ctx, farm, sellPulse);
  drawTopBar(ctx, farm);
  drawHintBar(ctx, farm);
  drawParticles(ctx, particles);
  drawCursor(ctx, farm, mouse);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
