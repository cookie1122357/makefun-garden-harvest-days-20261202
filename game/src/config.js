// Harvest Days — every tuning number, colour and layout constant lives here.
// Nothing in this file touches the DOM or the canvas; the other modules read it.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// Four seasons, cycled in order. growth multiplies how fast a watered crop grows.
export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', colour: '#8fce62', growth: 1.0 },
  { id: 'summer', name: 'Summer', short: 'SUM', colour: '#f2b705', growth: 1.35 },
  { id: 'autumn', name: 'Autumn', short: 'AUT', colour: '#e07b39', growth: 0.8 },
  { id: 'winter', name: 'Winter', short: 'WIN', colour: '#7fb3d5', growth: 0.45 },
];

// A season lasts this long in real play, or ends early after enough harvests.
export const SEASON_LENGTH_MS = 30000;
export const HARVESTS_PER_SEASON = 5;

// Three seeds. stages counts the visible growth steps before the golden mature step.
// bannedIn names the seasons a seed may not be sown in.
export const SEEDS = [
  { id: 'carrot', name: 'Carrot', cost: 2, sell: 5, stages: 3, growMs: 9000, colour: '#ff7f2a', leaf: '#3f9e4d', bannedIn: [] },
  { id: 'tomato', name: 'Tomato', cost: 4, sell: 10, stages: 4, growMs: 14000, colour: '#e63946', leaf: '#2e7d32', bannedIn: ['winter'] },
  { id: 'pumpkin', name: 'Pumpkin', cost: 6, sell: 16, stages: 4, growMs: 19000, colour: '#f4841c', leaf: '#558b2f', bannedIn: ['winter'] },
];

export const STARTING_COINS = 20;
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

// Water poured on a bed dries out after this long; a dry crop stops growing.
export const WATER_LASTS_MS = 9000;

// Fixed layout, in canvas pixels. The farm grid, panels and seed bar never move,
// so screenshots taken from ?shot= states always frame the same scene.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: CANVAS_WIDTH, h: 72 },
  calendar: { x: 430, y: 14, w: 120, h: 44, gap: 8 },
  farm: { x: 48, y: 96, bedW: 164, bedH: 118, gapX: 18, gapY: 18 },
  panel: { x: 790, y: 96, w: 442, h: 390 },
  seedBar: { x: 48, y: 520, cardW: 220, cardH: 150, gap: 18 },
  hint: { x: 48, y: 706, w: 1184, h: 66 },
};

export function seedById(id) {
  return SEEDS.find((seed) => seed.id === id) ?? null;
}

export function seasonById(id) {
  return SEASONS.find((season) => season.id === id) ?? SEASONS[0];
}
