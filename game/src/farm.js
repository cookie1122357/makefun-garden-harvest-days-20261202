// Harvest Days — the farm itself: beds, crops, water, growth and seasons.
// Pure state logic only: no canvas, no input. ui.js draws what this module owns,
// main.js calls these functions when the player acts or time passes.

import {
  BED_COLS, BED_COUNT, HARVESTS_PER_SEASON, LAYOUT, SEASONS, SEASON_LENGTH_MS, WATER_LASTS_MS,
} from './config.js';
import { seedById } from './config.js';

// A bed is either empty or holds one crop:
//   { seed: 'carrot', progress: 0..1, water: 0..1 }
// progress 1 means mature (golden, ready to harvest). water drains over time;
// a crop only grows while it still has water.
export function createFarm() {
  return {
    beds: Array.from({ length: BED_COUNT }, () => ({ seed: null, progress: 0, water: 0 })),
    seasonIndex: 0,
    day: 1,
    seasonMs: 0,
    harvestsThisSeason: 0,
    coins: 20,
    inventory: { carrot: 0, tomato: 0, pumpkin: 0 },
    selectedSeed: 'carrot',
    tool: 'seed', // 'seed' plants, 'can' waters
    message: 'Pick a seed, then click an empty bed to sow it.',
  };
}

export function currentSeason(farm) {
  return SEASONS[farm.seasonIndex % SEASONS.length];
}

// Visible growth step of a crop: 0 = just sown, up to seed.stages, then mature.
export function cropStage(bed) {
  if (!bed.seed) return -1;
  if (bed.progress >= 1) return seedById(bed.seed).stages + 1; // mature, golden
  const seed = seedById(bed.seed);
  return Math.min(seed.stages, Math.floor(bed.progress * (seed.stages + 1)));
}

export function isMature(bed) {
  return bed.seed !== null && bed.progress >= 1;
}

export function canPlantInSeason(seedId, seasonId) {
  const seed = seedById(seedId);
  return seed !== null && !seed.bannedIn.includes(seasonId);
}

export function sowBed(farm, bedIndex, seedId) {
  const bed = farm.beds[bedIndex];
  if (!bed || bed.seed) return { ok: false, why: 'That bed is already planted.' };
  const seed = seedById(seedId);
  if (!seed) return { ok: false, why: 'Pick a seed first.' };
  if (!canPlantInSeason(seedId, currentSeason(farm).id)) {
    return { ok: false, why: `${seed.name} cannot be sown in ${currentSeason(farm).name}.` };
  }
  if (farm.coins < seed.cost) {
    return { ok: false, why: `Not enough coins — ${seed.name} costs ${seed.cost}.` };
  }
  farm.coins -= seed.cost;
  bed.seed = seedId;
  bed.progress = 0;
  bed.water = 0;
  farm.message = `${seed.name} sown! Water it with the can so it grows.`;
  return { ok: true };
}

export function waterBed(farm, bedIndex) {
  const bed = farm.beds[bedIndex];
  if (!bed || !bed.seed) return { ok: false, why: 'Nothing planted here to water.' };
  if (isMature(bed)) return { ok: false, why: 'Already ripe — click it to harvest.' };
  if (bed.water > 0.85) return { ok: false, why: 'Already soaked. Let it drink.' };
  bed.water = 1;
  farm.message = 'Watered! Watch it grow while the soil is wet.';
  return { ok: true };
}

export function harvestBed(farm, bedIndex) {
  const bed = farm.beds[bedIndex];
  if (!bed || !isMature(bed)) return { ok: false, why: 'Not ripe yet — water it and wait.' };
  const seed = seedById(bed.seed);
  farm.inventory[bed.seed] += 1;
  farm.harvestsThisSeason += 1;
  farm.message = `Harvested a ${seed.name}! Sell it from the basket for ${seed.sell} coins.`;
  bed.seed = null;
  bed.progress = 0;
  bed.water = 0;
  if (farm.harvestsThisSeason >= HARVESTS_PER_SEASON) advanceSeason(farm);
  return { ok: true };
}

export function sellHarvest(farm) {
  let earned = 0;
  let count = 0;
  for (const seedId of Object.keys(farm.inventory)) {
    const seed = seedById(seedId);
    earned += farm.inventory[seedId] * seed.sell;
    count += farm.inventory[seedId];
    farm.inventory[seedId] = 0;
  }
  if (count === 0) return { ok: false, why: 'Basket is empty — harvest something first.' };
  farm.coins += earned;
  farm.message = `Sold ${count} crop${count > 1 ? 's' : ''} for ${earned} coins!`;
  return { ok: true, earned, count };
}

export function advanceSeason(farm) {
  farm.seasonIndex = (farm.seasonIndex + 1) % SEASONS.length;
  farm.day = 1;
  farm.seasonMs = 0;
  farm.harvestsThisSeason = 0;
  farm.message = `${currentSeason(farm).name} has arrived — growth speeds have changed.`;
}

// One frame of time. Crops drink only while wet; a season turns over on the clock.
export function tickFarm(farm, dtMs) {
  farm.seasonMs += dtMs;
  if (farm.seasonMs >= SEASON_LENGTH_MS) advanceSeason(farm);
  const season = currentSeason(farm);
  for (const bed of farm.beds) {
    if (!bed.seed || bed.water <= 0) continue;
    const seed = seedById(bed.seed);
    bed.progress = Math.min(1, bed.progress + (dtMs / seed.growMs) * season.growth);
    bed.water = Math.max(0, bed.water - dtMs / WATER_LASTS_MS);
    if (bed.progress >= 1) bed.water = 0;
  }
  farm.day = 1 + Math.floor((farm.seasonMs / SEASON_LENGTH_MS) * 10);
}

// Bed rectangle in canvas pixels, shared by drawing and click handling.
export function bedRect(index) {
  const { x, y, bedW, bedH, gapX, gapY } = LAYOUT.farm;
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return { x: x + col * (bedW + gapX), y: y + row * (bedH + gapY), w: bedW, h: bedH };
}
