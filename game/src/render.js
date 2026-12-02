// render.js — all canvas drawing for Sunpatch Garden.
//
// One fixed logical stage, 1280 x 800, scaled to the window. The garden is
// the hero: 24 wooden-framed beds in the middle, the pond and the two stalls
// at the sides, the gardener walking among them with the can in hand. The
// season calendar, coins and goal live in the top bar; the tool belt and the
// Harvest Basket live along the bottom.

import { CROPS, SEASONS, STAGES, cropById, cropSeasonLabel } from './crops.js';
import {
  BED_COUNT, DAYS_PER_SEASON, SEASON_GOAL, bedAt, bedCenter, bedRect,
  marketRect, pondRect, shopRect, basketCount, goalProgress, saleMultiplier,
} from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const SEASON_COLORS = ['#8fd694', '#ffd166', '#e07a4a', '#a8d8ea'];
const SEASON_SKY = [
  ['#bfe8ff', '#e8f7d9'],
  ['#a5dcf7', '#fff3c4'],
  ['#f7d9a8', '#fbeed3'],
  ['#cfe0f4', '#eef3fa'],
];
const WEATHER_ICON = { sunny: '☀', cloudy: '☁', rain: '☂', snow: '❄' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** The whole frame: background, garden, HUD, panels, overlays. */
export function drawGame(ctx, state, time) {
  drawSky(ctx, state, time);
  drawGround(ctx, state);
  drawShopBuilding(ctx, state);
  drawMarketBuilding(ctx, state);
  drawPond(ctx, state, time);
  for (let i = 0; i < BED_COUNT; i++) drawBed(ctx, state, i, time);
  drawGardener(ctx, state, time);
  drawParticles(ctx, state);
  drawFloats(ctx, state);
  drawHud(ctx, state);
  drawToolBelt(ctx, state);
  drawMessage(ctx, state);
  if (state.screen === 'shop') drawShopPanel(ctx, state);
  if (state.screen === 'market') drawMarketPanel(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, time);
  if (state.screen === 'paused') drawPaused(ctx, state);
  if (state.selftest) drawSelftest(ctx, state);
}

/* ---------------- background ---------------- */

function drawSky(ctx, state, time) {
  const [top, bottom] = SEASON_SKY[state.season];
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) {
    const cx = ((time * 6 + i * 430) % (VIEW_W + 260)) - 130;
    const cy = 34 + i * 26;
    ellipse(ctx, cx, cy, 46, 16);
    ellipse(ctx, cx + 30, cy + 6, 34, 13);
    ellipse(ctx, cx - 32, cy + 7, 28, 11);
  }
  // Sun or moon in the top-right corner of the sky.
  const sunX = 1210;
  const sunY = 92;
  ctx.fillStyle = state.daylight < 0.25 ? '#f4f1de' : '#ffd94d';
  circle(ctx, sunX, sunY, 24);
  ctx.strokeStyle = 'rgba(255,217,77,0.6)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.1;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 30, sunY + Math.sin(a) * 30);
    ctx.lineTo(sunX + Math.cos(a) * 40, sunY + Math.sin(a) * 40);
    ctx.stroke();
  }
}

function drawGround(ctx, state) {
  // Grass field.
  ctx.fillStyle = state.season === 3 ? '#dfe9e4' : '#79b657';
  ctx.fillRect(0, 132, VIEW_W, VIEW_H - 132);
  // Mown stripes.
  ctx.fillStyle = state.season === 3 ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.07)';
  for (let i = 0; i < 8; i += 2) ctx.fillRect(0, 132 + i * 84, VIEW_W, 84);
  // Stone path down the middle of the beds.
  ctx.fillStyle = '#cbb89a';
  ctx.fillRect(150, 534, 792, 26);
  ctx.fillStyle = '#b7a184';
  for (let x = 160; x < 930; x += 66) {
    roundRect(ctx, x, 538, 52, 18, 6);
    ctx.fill();
  }
}

/* ---------------- buildings ---------------- */

function drawShopBuilding(ctx, state) {
  const r = shopRect();
  ctx.fillStyle = '#8d6e4a';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.fillStyle = '#a67c52';
  roundRect(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 8);
  ctx.fill();
  // Awning.
  ctx.fillStyle = '#e63946';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(r.x + 8 + i * 28, r.y + 8, 26, 18);
  }
  ctx.fillStyle = '#fff3e0';
  for (let i = 0; i < 4; i += 2) {
    ctx.fillRect(r.x + 8 + i * 28, r.y + 8, 26, 18);
  }
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SEED', r.x + r.w / 2, r.y + 52);
  ctx.fillText('SHOP', r.x + r.w / 2, r.y + 70);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#5b4632';
  ctx.fillText('click to buy', r.x + r.w / 2, r.y + 92);
  // Little seed packets on the counter.
  const cols = ['#7ec850', '#e63946', '#ff7f2a', '#d62828', '#ffd60a', '#f4841c'];
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    roundRect(ctx, r.x + 12 + i * 16, r.y + r.h - 22, 13, 16, 2);
    ctx.fill();
  });
}

function drawMarketBuilding(ctx, state) {
  const r = marketRect();
  ctx.fillStyle = '#7a5a38';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.fillStyle = '#c98f4e';
  roundRect(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 8);
  ctx.fill();
  // Striped awning.
  ctx.fillStyle = '#2a9d8f';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(r.x + 8 + i * 28, r.y + 8, 26, 18);
  }
  ctx.fillStyle = '#fff3e0';
  for (let i = 0; i < 4; i += 2) {
    ctx.fillRect(r.x + 8 + i * 28, r.y + 8, 26, 18);
  }
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MARKET', r.x + r.w / 2, r.y + 52);
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = state.season === 3 ? '#b5179e' : '#5b4632';
  ctx.fillText(state.season === 3 ? 'WINTER x2!' : 'sell basket', r.x + r.w / 2, r.y + 70);
  // Fruit crates on the counter.
  ctx.fillStyle = '#e63946';
  circle(ctx, r.x + 30, r.y + 92, 6);
  circle(ctx, r.x + 44, r.y + 92, 6);
  ctx.fillStyle = '#ffd60a';
  circle(ctx, r.x + 62, r.y + 92, 6);
  ctx.fillStyle = '#f4841c';
  circle(ctx, r.x + 80, r.y + 92, 7);
  ctx.fillStyle = '#7ec850';
  circle(ctx, r.x + 96, r.y + 92, 5);
}

function drawPond(ctx, state, time) {
  const r = pondRect();
  ctx.fillStyle = '#6b8e5a';
  roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 18);
  ctx.fill();
  ctx.fillStyle = '#4d9de0';
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fill();
  // Ripples.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const rr = 14 + ((time * 12 + i * 22) % 44);
    ctx.beginPath();
    ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, rr, rr * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A lily pad and a flower.
  ctx.fillStyle = '#3f9e4d';
  ellipse(ctx, r.x + 34, r.y + 96, 16, 7);
  ctx.fillStyle = '#f4a7b9';
  circle(ctx, r.x + 34, r.y + 92, 4);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POND', r.x + r.w / 2, r.y + 22);
  ctx.font = '11px sans-serif';
  ctx.fillText('refill the can', r.x + r.w / 2, r.y + 38);
}

/* ---------------- beds and crops ---------------- */

function drawBed(ctx, state, i, time) {
  const bed = state.beds[i];
  const r = bedRect(i);
  // Wooden frame.
  ctx.fillStyle = '#8d6e4a';
  roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
  ctx.fill();
  ctx.fillStyle = '#a67c52';
  roundRect(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 6);
  ctx.fill();
  // Soil: dark and damp when wet, pale and cracked when dry.
  const wet = bed.moisture / 100;
  const soilR = Math.round(74 + (1 - wet) * 66);
  const soilG = Math.round(52 + (1 - wet) * 40);
  const soilB = Math.round(32 + (1 - wet) * 22);
  ctx.fillStyle = `rgb(${soilR},${soilG},${soilB})`;
  roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 5);
  ctx.fill();
  if (bed.moisture < 30) {
    // Cracked dry soil.
    ctx.strokeStyle = 'rgba(40,26,14,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r.x + 22, r.y + 18);
    ctx.lineTo(r.x + 34, r.y + 30);
    ctx.lineTo(r.x + 30, r.y + 44);
    ctx.moveTo(r.x + 74, r.y + 14);
    ctx.lineTo(r.x + 66, r.y + 30);
    ctx.lineTo(r.x + 78, r.y + 42);
    ctx.moveTo(r.x + 52, r.y + 52);
    ctx.lineTo(r.x + 60, r.y + 64);
    ctx.stroke();
  }
  if (bed.crop) drawCrop(ctx, state, i, time);
  if (bed.weed) drawWeed(ctx, r);
  if (bed.snail) drawSnail(ctx, state, i, time);
  if (bed.frozen || state.season === 3) {
    ctx.fillStyle = 'rgba(190,220,245,0.28)';
    roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 5);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❄ frozen', r.x + r.w / 2, r.y + r.h - 8);
  }
  // Moisture bar along the bottom of the bed.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, r.x + 8, r.y + r.h - 10, r.w - 16, 5, 2);
  ctx.fill();
  ctx.fillStyle = bed.moisture < 30 ? '#e07a4a' : '#4d9de0';
  roundRect(ctx, r.x + 8, r.y + r.h - 10, (r.w - 16) * (bed.moisture / 100), 5, 2);
  ctx.fill();
  // Ripe glow: a gentle pulse so ripe beds are easy to spot.
  if (bed.crop && bed.stage >= 4 && !bed.withered) {
    const pulse = 0.25 + 0.15 * Math.sin(time * 4 + i);
    ctx.strokeStyle = `rgba(255,217,77,${pulse.toFixed(2)})`;
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
    ctx.stroke();
  }
  // Stage label for the tiniest plants.
  if (bed.crop && bed.stage === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('seed', r.x + r.w / 2, r.y + 16);
  }
}

function drawCrop(ctx, state, i, time) {
  const bed = state.beds[i];
  const crop = cropById(bed.crop);
  const r = bedRect(i);
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 14;
  const sway = Math.sin(time * 1.6 + i * 0.9) * 1.5;
  if (bed.withered) {
    // Drooping grey-brown plant.
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 8, base - 14, cx - 14, base - 8);
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + 8, base - 12, cx + 14, base - 6);
    ctx.stroke();
    ctx.fillStyle = '#a08c5f';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('withered', cx, r.y + 16);
    return;
  }
  const s = bed.stage;
  if (s === 0) {
    ctx.fillStyle = '#f5e6c8';
    circle(ctx, cx - 12, base - 4, 2.5);
    circle(ctx, cx, base - 6, 2.5);
    circle(ctx, cx + 12, base - 4, 2.5);
    return;
  }
  if (s === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, base);
      ctx.lineTo(cx + dx - 2, base - 10);
      ctx.stroke();
    }
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, cx - 8, base - 12, 4, 3);
    ellipse(ctx, cx + 8, base - 12, 4, 3);
    return;
  }
  // Stages 2..4 share a stem; the plant grows taller and fruits appear.
  const height = s === 2 ? 18 : s === 3 ? 30 : 40;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - height / 2, cx + sway * 1.6, base - height);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  ellipse(ctx, cx - 10 + sway * 0.5, base - height * 0.45, 9, 5);
  ellipse(ctx, cx + 10 + sway * 0.5, base - height * 0.7, 9, 5);
  if (s === 2) return;
  if (s === 3) {
    // Buds, no fruit yet.
    ctx.fillStyle = crop.accent;
    circle(ctx, cx + sway, base - height - 2, 3);
    circle(ctx, cx - 8 + sway, base - height + 4, 2.5);
    circle(ctx, cx + 8 + sway, base - height + 4, 2.5);
    return;
  }
  // Stage 4: ripe fruit, drawn per crop.
  drawRipeFruit(ctx, crop, cx + sway, base - height, time);
}

function drawRipeFruit(ctx, crop, x, y, time) {
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, x, y + 8, 16, 12);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, x, y + 4, 11, 8);
    ctx.strokeStyle = crop.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 2);
    ctx.quadraticCurveTo(x, y + 8, x + 6, y + 2);
    ctx.stroke();
  } else if (crop.id === 'strawberry') {
    for (const [dx, dy] of [[-10, 2], [0, 8], [10, 2]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy);
      ctx.lineTo(x + dx - 5, y + dy + 8);
      ctx.lineTo(x + dx + 5, y + dy + 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    circle(ctx, x - 11, y + 5, 1);
    circle(ctx, x - 1, y + 11, 1);
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = crop.leaf;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + 6);
      ctx.lineTo(x + dx - 3, y - 8);
      ctx.lineTo(x + dx + 3, y - 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 6);
    ctx.lineTo(x + 5, y + 6);
    ctx.lineTo(x, y + 16);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'tomato') {
    circle(ctx, x - 10, y + 2, 6);
    circle(ctx, x + 9, y + 6, 6);
    circle(ctx, x, y - 4, 6.5);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    circle(ctx, x - 12, y, 1.8);
    circle(ctx, x - 2, y - 6, 1.8);
  } else if (crop.id === 'sunflower') {
    ctx.fillStyle = crop.fruit;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      ellipse(ctx, x + Math.cos(a) * 11, y + Math.sin(a) * 11, 5, 3);
    }
    ctx.fillStyle = crop.accent;
    circle(ctx, x, y, 8);
    ctx.fillStyle = '#ffd60a';
    circle(ctx, x - 3, y - 2, 1.5);
    circle(ctx, x + 3, y + 2, 1.5);
  } else if (crop.id === 'pumpkin') {
    ellipse(ctx, x - 8, y + 6, 11, 9);
    ellipse(ctx, x + 8, y + 6, 11, 9);
    ctx.fillStyle = crop.accent;
    ctx.fillRect(x - 2, y - 8, 4, 8);
  }
}

function drawWeed(ctx, r) {
  ctx.strokeStyle = '#2d6a2e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const dx of [-14, -4, 6, 16]) {
    ctx.moveTo(r.x + r.w / 2 + dx, r.y + r.h - 12);
    ctx.lineTo(r.x + r.w / 2 + dx + 3, r.y + r.h - 30);
  }
  ctx.stroke();
  ctx.fillStyle = '#2d6a2e';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('weed!', r.x + r.w / 2, r.y + 14);
}

function drawSnail(ctx, state, i, time) {
  const r = bedRect(i);
  const x = r.x + 18 + Math.sin(time * 0.7 + i) * 6;
  const y = r.y + r.h - 20;
  ctx.fillStyle = '#c9a06a';
  ellipse(ctx, x, y, 12, 5);
  ctx.fillStyle = '#b5651d';
  circle(ctx, x - 2, y - 6, 7);
  ctx.strokeStyle = '#7b4b1d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x - 2, y - 6, 3.5, 0, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#5b4632';
  circle(ctx, x + 10, y - 8, 1.5);
}

/* ---------------- gardener ---------------- */

function drawGardener(ctx, state, time) {
  const g = state.gardener;
  const bob = g.walking ? Math.sin(time * 10) * 2 : 0;
  const x = g.x;
  const y = g.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, x, g.y + 16, 16, 5);
  // Legs (overalls).
  ctx.fillStyle = '#3a6ea5';
  ctx.fillRect(x - 8, y + 2, 6, 14);
  ctx.fillRect(x + 2, y + 2, 6, 14);
  // Shirt.
  ctx.fillStyle = '#e07a4a';
  roundRect(ctx, x - 11, y - 12, 22, 16, 5);
  ctx.fill();
  // Arms: one holds the watering can out in front, always.
  ctx.strokeStyle = '#e07a4a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 10 * g.dir, y - 8);
  ctx.lineTo(x + 20 * g.dir, y - 2);
  ctx.stroke();
  drawCan(ctx, x + 26 * g.dir, y - 2, g.dir);
  // Head and straw hat.
  ctx.fillStyle = '#f2c9a0';
  circle(ctx, x, y - 20, 9);
  ctx.fillStyle = '#e9c46a';
  ellipse(ctx, x, y - 26, 15, 4);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(x - 8, y - 34, 16, 8);
  ctx.fillStyle = '#3d2b1f';
  circle(ctx, x - 3, y - 21, 1.2);
  circle(ctx, x + 3, y - 21, 1.2);
}

/** The watering can the gardener carries everywhere. */
function drawCan(ctx, x, y, dir) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = '#4d9de0';
  roundRect(ctx, -10, -10, 18, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#3a7bc2';
  ctx.fillRect(-14, -4, 6, 6); // spout base
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.lineTo(-24, -8);
  ctx.lineTo(-24, -2);
  ctx.lineTo(-14, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a7bc2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(8, -4, 6, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = '#9fd8ff';
  ctx.fillRect(-8, -8, 14, 3); // water line
  ctx.restore();
}

/* ---------------- particles and floating text ---------------- */

function drawParticles(ctx, state) {
  // Water droplets.
  ctx.fillStyle = '#7ec8f7';
  for (const d of state.drops) {
    circle(ctx, d.x, d.y, 2.5);
  }
  // Drifting petals / leaves / snowflakes.
  for (const p of state.petals) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      circle(ctx, 0, 0, p.size);
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = '#e07a4a';
      ellipse(ctx, 0, 0, p.size, p.size * 0.5);
    } else {
      ctx.fillStyle = '#f4a7b9';
      ellipse(ctx, 0, 0, p.size, p.size * 0.6);
    }
    ctx.restore();
  }
  // Rain streaks.
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(120,170,230,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const r of state.rain) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 3, r.y + 14);
    }
    ctx.stroke();
  }
}

function drawFloats(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px sans-serif';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = '#3d2b1f';
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

/* ---------------- HUD: calendar, weather, coins, goal ---------------- */

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(0, 0, VIEW_W, 132);
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(0, 128, VIEW_W, 4);
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Sunpatch Garden', 20, 34);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#6b5b45';
  ctx.fillText(`Year ${state.year} · ${SEASONS[state.season]} · Day ${state.day} of ${DAYS_PER_SEASON}`, 20, 56);

  // The 28-day season strip.
  const stripX = 330;
  const stripY = 16;
  const cell = 22;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const x = stripX + (d - 1) * cell;
    const isToday = d === state.day;
    ctx.fillStyle = isToday ? '#ffd94d' : SEASON_COLORS[state.season];
    roundRect(ctx, x, stripY, cell - 3, 26, 4);
    ctx.fill();
    if (isToday) {
      ctx.strokeStyle = '#b5179e';
      ctx.lineWidth = 2;
      roundRect(ctx, x, stripY, cell - 3, 26, 4);
      ctx.stroke();
    }
    ctx.fillStyle = isToday ? '#3d2b1f' : 'rgba(61,43,31,0.75)';
    ctx.fillText(String(d), x + (cell - 3) / 2, stripY + 18);
  }
  ctx.fillStyle = '#6b5b45';
  ctx.font = '11px sans-serif';
  ctx.fillText('season calendar — today is circled', stripX + (DAYS_PER_SEASON * cell) / 2, stripY + 42);

  // Weather + daylight.
  const wx = 330;
  const wy = 78;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3d2b1f';
  ctx.fillText(`${WEATHER_ICON[state.weather]} ${state.weather}`, wx, wy + 16);
  ctx.fillText(state.weather === 'rain' ? '— free watering!' : state.season === 3 ? '— Winter Market pays x2' : '', wx + 110, wy + 16);
  // Daylight bar.
  ctx.fillStyle = '#3d2b1f';
  ctx.font = '12px sans-serif';
  ctx.fillText('Daylight', wx + 330, wy + 16);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  roundRect(ctx, wx + 395, wy + 4, 130, 12, 6);
  ctx.fill();
  const dl = state.daylight;
  ctx.fillStyle = dl > 0.5 ? '#ffd94d' : dl > 0.25 ? '#ff9f1c' : '#e07a4a';
  roundRect(ctx, wx + 395, wy + 4, 130 * dl, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#6b5b45';
  ctx.fillText('press N to sleep', wx + 535, wy + 16);

  // Coins and season goal (top right).
  ctx.textAlign = 'right';
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`🪙 ${state.coins} coins`, VIEW_W - 24, 36);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#6b5b45';
  ctx.fillText(`Season goal: ${state.seasonEarnings} / ${SEASON_GOAL} coins`, VIEW_W - 24, 60);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  roundRect(ctx, VIEW_W - 224, 70, 200, 10, 5);
  ctx.fill();
  ctx.fillStyle = goalProgress(state) >= 1 ? '#2a9d8f' : '#ffd94d';
  roundRect(ctx, VIEW_W - 224, 70, 200 * Math.min(1, goalProgress(state)), 10, 5);
  ctx.fill();
  if (goalProgress(state) >= 1) {
    ctx.fillStyle = '#2a9d8f';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('✓ goal reached!', VIEW_W - 24, 96);
  }
}

/* ---------------- tool belt and basket ---------------- */

function drawToolBelt(ctx, state) {
  const y = 712;
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(0, 700, VIEW_W, 100);
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(0, 700, VIEW_W, 4);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('Tool belt', 20, y + 16);

  const slots = [
    { key: 'C', label: 'Can', sub: `${state.water}% water`, active: state.tool === 'can' },
    { key: 'V', label: 'Hand', sub: 'harvest · weed', active: state.tool === 'hand' },
  ];
  CROPS.forEach((crop, i) => {
    slots.push({
      key: String(i + 1),
      label: crop.name,
      sub: `${state.seeds[crop.id] || 0} seeds`,
      active: state.tool === `seed:${crop.id}`,
      color: crop.fruit,
    });
  });

  let x = 20;
  for (const slot of slots) {
    const w = 96;
    ctx.fillStyle = slot.active ? '#ffe9a8' : '#f3e9cf';
    roundRect(ctx, x, y + 24, w, 52, 8);
    ctx.fill();
    if (slot.active) {
      ctx.strokeStyle = '#b5179e';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y + 24, w, 52, 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#3d2b1f';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${slot.key}] ${slot.label}`, x + 8, y + 42);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#6b5b45';
    ctx.fillText(slot.sub, x + 8, y + 60);
    if (slot.color) {
      ctx.fillStyle = slot.color;
      circle(ctx, x + w - 14, y + 38, 6);
    }
    if (slot.label === 'Can') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      roundRect(ctx, x + 8, y + 66, w - 16, 5, 2);
      ctx.fill();
      ctx.fillStyle = '#4d9de0';
      roundRect(ctx, x + 8, y + 66, (w - 16) * (state.water / 100), 5, 2);
      ctx.fill();
    }
    x += w + 8;
  }

  // Harvest Basket panel.
  const bx = 900;
  ctx.fillStyle = '#f3e9cf';
  roundRect(ctx, bx, y + 24, 200, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`🧺 Basket: ${basketCount(state)} pcs`, bx + 10, y + 44);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#6b5b45';
  const parts = CROPS.filter((c) => (state.basket[c.id] || 0) > 0)
    .map((c) => `${c.name} x${state.basket[c.id]}`);
  const shown = parts.slice(0, 2).join(' · ');
  ctx.fillText(parts.length ? shown + (parts.length > 2 ? ' …' : '') : 'empty — harvest ripe crops', bx + 10, y + 62);

  // Sell button.
  ctx.fillStyle = '#2a9d8f';
  roundRect(ctx, 1120, y + 24, 140, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SELL BASKET', 1190, y + 46);
  ctx.font = '11px sans-serif';
  ctx.fillText(state.season === 3 ? 'Winter x2!' : 'at the market', 1190, y + 64);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, state) {
  if (state.messageLife <= 0 || !state.message) return;
  ctx.globalAlpha = Math.min(1, state.messageLife);
  ctx.fillStyle = 'rgba(61,43,31,0.9)';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(state.message).width + 28;
  roundRect(ctx, (VIEW_W - w) / 2, 668, w, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#fff8d6';
  ctx.fillText(state.message, VIEW_W / 2, 687);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

/* ---------------- panels ---------------- */

function drawPanelShell(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(40,30,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 340, 150, 600, 440, 16);
  ctx.fill();
  ctx.strokeStyle = '#8d6e4a';
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 150, 600, 440, 16);
  ctx.stroke();
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 640, 196);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#6b5b45';
  ctx.fillText(subtitle, 640, 220);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6b5b45';
  ctx.font = '12px sans-serif';
  ctx.fillText('click a row to buy/sell · Esc or click outside to close', 640 - 150, 570);
}

function drawShopPanel(ctx, state) {
  drawPanelShell(ctx, '🌱 Seed Shop', 'Packets of 5 seeds — plant only in the right season');
  let y = 248;
  ctx.textAlign = 'left';
  for (const crop of CROPS) {
    const afford = state.coins >= crop.seedPrice;
    ctx.fillStyle = afford ? '#f3e9cf' : '#e8dcc8';
    roundRect(ctx, 370, y, 540, 44, 8);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    circle(ctx, 392, y + 22, 10);
    ctx.fillStyle = '#3d2b1f';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(crop.name, 412, y + 19);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#6b5b45';
    ctx.fillText(`${cropSeasonLabel(crop)} · sells for ${crop.sellPrice} each · you own ${state.seeds[crop.id] || 0}`, 412, y + 36);
    ctx.fillStyle = afford ? '#2a9d8f' : '#999';
    roundRect(ctx, 800, y + 8, 92, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${crop.seedPrice} coins`, 846, y + 27);
    ctx.textAlign = 'left';
    y += 52;
  }
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Your coins: ${state.coins}`, 370, y + 8);
}

function drawMarketPanel(ctx, state) {
  const mult = saleMultiplier(state);
  drawPanelShell(
    ctx,
    '🧺 Market Stall',
    mult > 1 ? 'Winter Market — everything pays DOUBLE today!' : 'Sell your whole Harvest Basket',
  );
  let y = 248;
  ctx.textAlign = 'left';
  const ids = CROPS.filter((c) => (state.basket[c.id] || 0) > 0);
  if (ids.length === 0) {
    ctx.fillStyle = '#6b5b45';
    ctx.font = '15px sans-serif';
    ctx.fillText('Your basket is empty. Harvest ripe crops (hand tool) and come back!', 370, y + 20);
  }
  let total = 0;
  for (const crop of ids) {
    const n = state.basket[crop.id];
    const price = sellPriceToday(state, crop);
    total += n * price;
    ctx.fillStyle = '#f3e9cf';
    roundRect(ctx, 370, y, 540, 40, 8);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    circle(ctx, 392, y + 20, 9);
    ctx.fillStyle = '#3d2b1f';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${crop.name} x${n}`, 412, y + 25);
    ctx.textAlign = 'right';
    ctx.fillText(`${n} x ${price} = ${n * price} coins`, 890, y + 25);
    ctx.textAlign = 'left';
    y += 48;
  }
  if (ids.length > 0) {
    ctx.fillStyle = '#2a9d8f';
    roundRect(ctx, 370, y + 6, 540, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SELL ALL — ${total} coins`, 640, y + 35);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Season earnings so far: ${state.seasonEarnings} / ${SEASON_GOAL} coins`, 370, 540);
}

/* ---------------- overlays ---------------- */

function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(30,60,30,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 290, 130, 700, 480, 20);
  ctx.fill();
  ctx.strokeStyle = '#8d6e4a';
  ctx.lineWidth = 4;
  roundRect(ctx, 290, 130, 700, 480, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2a7a3a';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText('🌻 Sunpatch Garden', 640, 220);
  ctx.fillStyle = '#6b5b45';
  ctx.font = '17px sans-serif';
  ctx.fillText('Plant, water, harvest — and beat the season goal of 250 coins.', 640, 258);
  ctx.fillText('Rain waters for free. Winter freezes the garden, but pays double.', 640, 284);
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 330);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#5b4632';
  const lines = [
    'WASD / arrows — walk around the garden',
    'Click a bed — plant / water / harvest (depends on your tool)',
    'Keys 1–6 — pick a seed · C — watering can · V — hand',
    'Click the pond to refill the can · Click the stalls to buy & sell',
    'N — sleep and end the day (crops grow overnight)',
    'M — mute · P — pause',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 358 + i * 24));
  ctx.fillStyle = '#2a9d8f';
  roundRect(ctx, 490, 520, 300, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  const pulse = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Press Enter to start', 640, 554);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(30,30,30,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 480, 320, 320, 140, 16);
  ctx.fill();
  ctx.fillStyle = '#3d2b1f';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', 640, 380);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#6b5b45';
  ctx.fillText('Press P to keep gardening', 640, 412);
  ctx.textAlign = 'left';
}

function drawSelftest(ctx, state) {
  const r = state.selftest;
  if (!r) return;
  ctx.fillStyle = 'rgba(20,20,20,0.82)';
  ctx.fillRect(40, 150, 560, 60 + r.lines.length * 22);
  ctx.fillStyle = r.passed ? '#7CFC98' : '#ff8a80';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(r.passed ? 'SELFTEST PASS' : 'SELFTEST FAIL', 60, 182);
  ctx.font = '14px monospace';
  r.lines.forEach((line, i) => {
    ctx.fillStyle = line.startsWith('ok') ? '#b9f6ca' : '#ffccbc';
    ctx.fillText(line, 60, 210 + i * 22);
  });
}
