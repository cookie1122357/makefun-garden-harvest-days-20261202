// Harvest Days — everything the player sees: the season calendar, the beds and
// their crops at every growth stage, the seed bar, the basket panel, the watering
// can cursor and the particles. It only draws; farm.js owns the rules.

import { BED_COLS, BED_ROWS, LAYOUT, SEASONS, SEEDS, seedById } from './config.js';
import { bedRect, cropStage, currentSeason, isMature } from './farm.js';

const SKY = { spring: '#bfe3a8', summer: '#a8d97e', autumn: '#d9c48a', winter: '#c3d5e2' };
const GRASS = { spring: '#8fce62', summer: '#79c94f', autumn: '#b59a55', winter: '#dfe9ee' };
const SOIL_DRY = '#8a5a33';
const SOIL_WET = '#5f3d1e';

export function pointInRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', bold = false) {
  ctx.fillStyle = colour;
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// ---- background and top bar ----

export function drawBackdrop(ctx, farm) {
  const season = currentSeason(farm);
  ctx.fillStyle = SKY[season.id];
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = GRASS[season.id];
  ctx.fillRect(0, LAYOUT.topBar.h, 1280, 800 - LAYOUT.topBar.h);
  // Soft fence line under the top bar.
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, LAYOUT.topBar.h - 4, 1280, 4);
}

export function drawTopBar(ctx, farm) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, bar.h - 2, 1280, 2);
  text(ctx, 'Harvest Days', 48, 38, 30, '#3d5a1e', 'left', true);
  // A small leaf sprout beside the title.
  ctx.fillStyle = '#3f9e4d';
  ctx.beginPath();
  ctx.ellipse(24, 30, 5, 12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(32, 30, 5, 12, 0.5, 0, Math.PI * 2);
  ctx.fill();
  drawCalendar(ctx, farm);
  text(ctx, `Day ${farm.day}`, 1080, 26, 18, '#6b4f2a', 'right');
  text(ctx, `Coins: ${farm.coins}`, 1080, 52, 20, '#8a6d1f', 'right', true);
  // Coin purse icon.
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.arc(1112, 52, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9930a';
  ctx.beginPath();
  ctx.arc(1112, 52, 5, 0, Math.PI * 2);
  ctx.fill();
}

// The four-season calendar strip: the current season is raised and glowing.
export function drawCalendar(ctx, farm) {
  const cal = LAYOUT.calendar;
  SEASONS.forEach((season, i) => {
    const x = cal.x + i * (cal.w + cal.gap);
    const active = i === farm.seasonIndex % SEASONS.length;
    ctx.fillStyle = active ? season.colour : 'rgba(0,0,0,0.10)';
    roundRect(ctx, x, active ? cal.y - 4 : cal.y, cal.w, active ? cal.h + 8 : cal.h, 10);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    text(ctx, season.name, x + cal.w / 2, cal.y + cal.h / 2 + (active ? -2 : 0), 17, active ? '#fff' : '#5a4632', 'center', active);
  });
  text(ctx, 'SEASON', cal.x - 14, cal.y + cal.h / 2, 13, '#8a7a5f', 'right', true);
}

// ---- beds and crops ----

function drawCrop(ctx, bed, cx, baseY) {
  const seed = seedById(bed.seed);
  const stage = cropStage(bed);
  const mature = isMature(bed);
  ctx.strokeStyle = seed.leaf;
  ctx.fillStyle = seed.leaf;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';

  if (stage === 0) {
    // Freshly sown: three seeds in a row, one hairline sprout.
    ctx.fillStyle = '#5b3a1e';
    [-22, 0, 22].forEach((dx) => {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 8);
    ctx.lineTo(cx, baseY - 16);
    ctx.stroke();
    return;
  }
  if (stage === 1) {
    // Sprout: two small leaves.
    leaf(ctx, cx - 8, baseY - 10, -0.7, 12);
    leaf(ctx, cx + 8, baseY - 10, 0.7, 12);
    return;
  }
  const height = stage === 2 ? 34 : stage === 3 ? 48 : 52;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx - 6, baseY - height / 2, cx, baseY - height);
  ctx.stroke();
  leaf(ctx, cx - 12, baseY - height * 0.45, -0.8, 15);
  leaf(ctx, cx + 12, baseY - height * 0.65, 0.8, 15);
  if (stage >= 3) {
    // Fruit / flower dots in the seed's own colour.
    ctx.fillStyle = seed.colour;
    [[-14, baseY - height * 0.55], [10, baseY - height * 0.8], [0, baseY - height - 4]].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(cx + fx, fy, stage === 3 ? 6 : 8, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  if (mature) {
    // Ripe: a golden glow and a big golden harvest.
    const glow = ctx.createRadialGradient(cx, baseY - 30, 4, cx, baseY - 30, 52);
    glow.addColorStop(0, 'rgba(255, 215, 0, 0.55)');
    glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 56, baseY - 86, 112, 96);
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(cx, baseY - height - 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawStar(ctx, cx - 26, baseY - height - 2, 7, '#fff3b0');
    drawStar(ctx, cx + 26, baseY - height + 6, 5, '#fff3b0');
  }
}

function leaf(ctx, x, y, angle, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 2.4, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A four-point sparkle, drawn with lines so it never depends on a font glyph.
function drawStar(ctx, x, y, size, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.lineTo(x + size, y);
  ctx.moveTo(x, y - size);
  ctx.lineTo(x, y + size);
  ctx.stroke();
}

export function drawBeds(ctx, farm, hoverBed) {
  for (let i = 0; i < BED_COLS * BED_ROWS; i += 1) {
    const bed = farm.beds[i];
    const rect = bedRect(i);
    const season = currentSeason(farm);
    // Wooden bed frame.
    ctx.fillStyle = '#a9743f';
    roundRect(ctx, rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, 12);
    ctx.fill();
    // Soil: darker while wet, furrowed lines while dry.
    ctx.fillStyle = bed.water > 0 ? SOIL_WET : SOIL_DRY;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    if (bed.water <= 0) {
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      [0.3, 0.55, 0.8].forEach((f) => {
        ctx.beginPath();
        ctx.moveTo(rect.x + 10, rect.y + rect.h * f);
        ctx.lineTo(rect.x + rect.w - 10, rect.y + rect.h * f);
        ctx.stroke();
      });
    } else {
      // Wet sheen and a droplet badge.
      ctx.fillStyle = 'rgba(90,160,255,0.25)';
      roundRect(ctx, rect.x, rect.y, rect.w, 26, 8);
      ctx.fill();
      // Droplet badge for a wet bed.
      ctx.fillStyle = '#5aa0ff';
      ctx.beginPath();
      ctx.arc(rect.x + rect.w - 18, rect.y + 18, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(rect.x + rect.w - 18, rect.y + 8);
      ctx.lineTo(rect.x + rect.w - 12, rect.y + 17);
      ctx.lineTo(rect.x + rect.w - 24, rect.y + 17);
      ctx.closePath();
      ctx.fill();
    }
    if (bed.seed) {
      drawCrop(ctx, bed, rect.x + rect.w / 2, rect.y + rect.h - 14);
      if (isMature(bed)) {
        text(ctx, 'RIPE — click to harvest!', rect.x + rect.w / 2, rect.y + 12, 12, '#fff3b0', 'center', true);
      }
    } else if (season.id === 'winter') {
      // Snow dust on an empty winter bed.
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w / 2 - 8, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, 'snow', rect.x + rect.w / 2, rect.y + rect.h / 2, 13, '#7a8a99', 'center');
    } else {
      text(ctx, '+ sow here', rect.x + rect.w / 2, rect.y + rect.h / 2, 15, 'rgba(255,255,255,0.55)', 'center');
    }
    if (hoverBed === i) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 10);
      ctx.stroke();
    }
  }
}

// ---- seed bar ----

export function seedCardRect(index) {
  const bar = LAYOUT.seedBar;
  return { x: bar.x + index * (bar.cardW + bar.gap), y: bar.y, w: bar.cardW, h: bar.cardH };
}

export function drawSeedBar(ctx, farm) {
  const season = currentSeason(farm);
  text(ctx, 'SEED POUCH — click a seed, then a bed', LAYOUT.seedBar.x, LAYOUT.seedBar.y - 14, 16, '#3d5a1e', 'left', true);
  SEEDS.forEach((seed, i) => {
    const rect = seedCardRect(i);
    const banned = seed.bannedIn.includes(season.id);
    const selected = farm.selectedSeed === seed.id && farm.tool === 'seed';
    ctx.fillStyle = banned ? 'rgba(120,120,120,0.55)' : '#fff8e7';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#2e7d32' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = selected ? 4 : 2;
    ctx.stroke();
    // Seed packet swatch.
    ctx.fillStyle = seed.colour;
    roundRect(ctx, rect.x + 16, rect.y + 16, 44, 44, 8);
    ctx.fill();
    text(ctx, seed.name[0], rect.x + 38, rect.y + 40, 24, '#fff', 'center', true);
    text(ctx, seed.name, rect.x + 72, rect.y + 30, 20, banned ? '#777' : '#3d2b1a', 'left', true);
    text(ctx, `${seed.cost} coins  →  sells ${seed.sell}`, rect.x + 72, rect.y + 56, 14, banned ? '#999' : '#6b4f2a', 'left');
    text(ctx, banned ? `x cannot sow in ${season.name}` : `grows in ~${Math.round(seed.growMs / 1000)}s when watered`, rect.x + 16, rect.y + 92, 14, banned ? '#a33' : '#5a4632', 'left');
    text(ctx, banned ? 'FROZEN OUT' : selected ? 'SELECTED' : 'click to pick', rect.x + 16, rect.y + 122, 13, banned ? '#a33' : selected ? '#2e7d32' : '#8a7a5f', 'left', true);
  });
  // Fourth card: the watering can tool.
  const canRect = { x: LAYOUT.seedBar.x + 3 * (LAYOUT.seedBar.cardW + LAYOUT.seedBar.gap), y: LAYOUT.seedBar.y, w: 220, h: LAYOUT.seedBar.cardH };
  const canActive = farm.tool === 'can';
  ctx.fillStyle = canActive ? '#dbeafe' : '#eef3f6';
  roundRect(ctx, canRect.x, canRect.y, canRect.w, canRect.h, 12);
  ctx.fill();
  ctx.strokeStyle = canActive ? '#2563eb' : 'rgba(0,0,0,0.15)';
  ctx.lineWidth = canActive ? 4 : 2;
  ctx.stroke();
  drawWateringCan(ctx, canRect.x + 30, canRect.y + 38, 1.0);
  text(ctx, 'Watering Can', canRect.x + 72, canRect.y + 30, 20, '#1e3a5f', 'left', true);
  text(ctx, 'click a planted bed', canRect.x + 72, canRect.y + 56, 14, '#5a6b7a', 'left');
  text(ctx, 'crops only grow while wet', canRect.x + 16, canRect.y + 92, 14, '#5a6b7a', 'left');
  text(ctx, canActive ? 'IN HAND' : 'click or press C', canRect.x + 16, canRect.y + 122, 13, canActive ? '#2563eb' : '#8a7a5f', 'left', true);
}

export function canButtonRect() {
  const bar = LAYOUT.seedBar;
  return { x: bar.x + 3 * (bar.cardW + bar.gap), y: bar.y, w: 220, h: bar.cardH };
}

// ---- side panel: basket, coins, sell ----

export function sellButtonRect() {
  const p = LAYOUT.panel;
  return { x: p.x + 24, y: p.y + 296, w: p.w - 48, h: 56 };
}

export function drawSidePanel(ctx, farm, sellPulse) {
  const p = LAYOUT.panel;
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'Harvest Basket', p.x + 24, p.y + 30, 22, '#3d2b1a', 'left', true);
  let y = p.y + 74;
  let total = 0;
  SEEDS.forEach((seed) => {
    const n = farm.inventory[seed.id];
    total += n;
    ctx.fillStyle = seed.colour;
    ctx.beginPath();
    ctx.arc(p.x + 38, y, 12, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, seed.name, p.x + 62, y, 18, '#3d2b1a', 'left');
    text(ctx, `× ${n}`, p.x + p.w - 24, y, 18, '#3d2b1a', 'right', true);
    y += 40;
  });
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.moveTo(p.x + 24, y + 4);
  ctx.lineTo(p.x + p.w - 24, y + 4);
  ctx.stroke();
  text(ctx, 'Basket total', p.x + 24, y + 30, 16, '#6b4f2a', 'left');
  text(ctx, `${total} crops`, p.x + p.w - 24, y + 30, 16, '#3d2b1a', 'right', true);
  text(ctx, `Coins: ${farm.coins}`, p.x + 24, y + 62, 20, '#8a6d1f', 'left', true);
  text(ctx, `Season: ${currentSeason(farm).name} ×${currentSeason(farm).growth} growth`, p.x + 24, y + 92, 15, '#5a4632', 'left');
  // Sell button.
  const sell = sellButtonRect();
  ctx.fillStyle = sellPulse ? '#f2b705' : '#2e7d32';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 12);
  ctx.fill();
  if (sellPulse) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  text(ctx, total > 0 ? `SELL ALL — earn ${basketValue(farm)} coins` : 'SELL ALL', sell.x + sell.w / 2, sell.y + sell.h / 2, 20, '#fff', 'center', true);
}

export function basketValue(farm) {
  return SEEDS.reduce((sum, seed) => sum + farm.inventory[seed.id] * seed.sell, 0);
}

// ---- hint bar, cursor, particles ----

export function drawHintBar(ctx, farm) {
  const h = LAYOUT.hint;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, h.x, h.y, h.w, h.h, 12);
  ctx.fill();
  text(ctx, farm.message, h.x + 20, h.y + 22, 17, '#fff', 'left');
  text(ctx, '1/2/3 pick seed · C watering can · X sell all · click a ripe golden crop to harvest', h.x + 20, h.y + 48, 14, 'rgba(255,255,255,0.75)', 'left');
}

export function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3b82c4';
  roundRect(ctx, -14, -10, 28, 22, 6);
  ctx.fill();
  ctx.strokeStyle = '#2b5f8f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -6);
  ctx.lineTo(26, -14);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.arc(-20, -4, 7, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7fb3d5';
  ctx.fillRect(-14, -13, 28, 5);
  ctx.restore();
}

export function drawCursor(ctx, farm, mouse) {
  if (!mouse.inside) return;
  if (farm.tool === 'can') {
    drawWateringCan(ctx, mouse.x, mouse.y, 1.6);
    // Falling droplets under the spout.
    ctx.fillStyle = 'rgba(90,160,255,0.9)';
    [0, 1, 2].forEach((i) => {
      ctx.beginPath();
      ctx.arc(mouse.x + 34 + i * 3, mouse.y + 8 + i * 12, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    const seed = seedById(farm.selectedSeed);
    ctx.fillStyle = seed.colour;
    roundRect(ctx, mouse.x - 12, mouse.y - 16, 24, 32, 4);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, seed.name[0], mouse.x, mouse.y + 1, 16, '#fff', 'center', true);
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    if (p.type === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'drop') {
      ctx.fillStyle = 'rgba(90,160,255,0.85)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'spark') {
      drawStar(ctx, p.x, p.y, 8, '#ffd700');
    }
  }
}
