// state.js — the whole garden state and the rules that change it overnight.
//
// One state object holds the 24 beds, the gardener, the inventories, the
// calendar and the weather. Pure rule functions here mutate it; rendering
// and input live in their own modules and never touch these rules directly.

import { CROPS, cropById, cropInSeason } from './crops.js';

export const BED_COUNT = 24;
export const BED_COLS = 6;
export const BED_ROWS = 4;
export const DAYS_PER_SEASON = 28;
export const CAN_CAPACITY = 100;
export const WATER_PER_BED = 10;
export const SEASON_GOAL = 250;
export const START_COINS = 60;

/** A mulberry-seeded PRNG so screenshot scenes and self-tests are stable. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One empty bed: no crop, dry-ish soil, no weed, no snail. */
export function emptyBed() {
  return { crop: null, stage: 0, moisture: 35, weed: false, snail: false, withered: false, frozen: false };
}

/** A fresh game state. `seed` drives weather and overnight events. */
export function createState(seed = 20261201) {
  const rng = makeRandom(seed);
  const state = {
    seed,
    rng,
    screen: 'title', // title | play | paused | shop | market | over
    day: 1, // 1..28 inside the current season
    season: 0, // 0 Spring, 1 Summer, 2 Autumn, 3 Winter
    year: 1,
    weather: 'sunny', // sunny | cloudy | rain | snow
    daylight: 1, // 1 = morning, 0 = night; drains while playing
    coins: START_COINS,
    seasonEarnings: 0,
    totalEarnings: 0,
    water: CAN_CAPACITY,
    tool: 'can', // can | hand | seed:<cropId>
    seeds: { lettuce: 5, strawberry: 0, carrot: 5, tomato: 0, sunflower: 0, pumpkin: 0 },
    basket: {}, // cropId -> count
    beds: Array.from({ length: BED_COUNT }, () => emptyBed()),
    gardener: { x: 640, y: 640, dir: 1, walking: false },
    floats: [], // floating harvest text {x, y, text, color, life}
    drops: [], // water droplets {x, y, vy, life}
    petals: [], // drifting petals / leaves / snow {x, y, vx, vy, kind, size, rot}
    rain: [], // rain streaks {x, y, vy}
    snails: [], // loose snails {bed, x, y, dir}
    message: '',
    messageLife: 0,
    muted: false,
    nightCount: 0,
    harvestedTotal: 0,
    soldTotal: 0,
    shopTab: 'seeds',
    selftest: null,
    shot: null,
  };
  rollWeather(state);
  return state;
}

/** Pick today's weather from the season's table. */
export function rollWeather(state) {
  const table = [
    ['sunny', 'sunny', 'cloudy', 'rain', 'rain', 'cloudy'],
    ['sunny', 'sunny', 'sunny', 'cloudy', 'rain', 'cloudy'],
    ['cloudy', 'cloudy', 'rain', 'sunny', 'rain', 'cloudy'],
    ['snow', 'snow', 'cloudy', 'snow', 'cloudy', 'snow'],
  ][state.season];
  state.weather = table[Math.floor(state.rng() * table.length)];
}

/** Winter doubles every sale price at the market stall. */
export function saleMultiplier(state) {
  return state.season === 3 ? 2 : 1;
}

/** Coins one piece of a crop sells for today. */
export function sellPriceToday(state, crop) {
  return crop.sellPrice * saleMultiplier(state);
}

/** Show a short hint line at the bottom of the screen. */
export function say(state, text) {
  state.message = text;
  state.messageLife = 3.2;
}

/** Add a floating text over a bed. */
export function floatText(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#fff8d6', life: 1.4 });
  if (state.floats.length > 40) state.floats.shift();
}

/** The bed index under a canvas point, or -1 when the point hits no bed. */
export function bedAt(state, px, py) {
  for (let i = 0; i < state.beds.length; i++) {
    const b = bedRect(i);
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return i;
  }
  return -1;
}

/** Screen rectangle of bed i (6 columns x 4 rows in the garden plot). */
export function bedRect(i) {
  const col = i % BED_COLS;
  const row = Math.floor(i / BED_COLS);
  return { x: 150 + col * 132, y: 150 + row * 96, w: 118, h: 82 };
}

/** Centre of bed i, for particles and floating text. */
export function bedCenter(i) {
  const b = bedRect(i);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

/** The pond's rectangle (bottom-left corner of the garden). */
export function pondRect() {
  return { x: 24, y: 560, w: 118, h: 130 };
}

/** The seed shop's rectangle (top-left, beside the beds). */
export function shopRect() {
  return { x: 24, y: 150, w: 118, h: 110 };
}

/** The market stall's rectangle (top-right, beside the beds). */
export function marketRect() {
  return { x: 1138, y: 150, w: 118, h: 110 };
}

/** Plant one seed of the selected crop in bed i. Returns true on success. */
export function plantSeed(state, i) {
  const bed = state.beds[i];
  const tool = state.tool;
  if (!tool.startsWith('seed:')) return false;
  const crop = cropById(tool.slice(5));
  if (!crop) return false;
  if (bed.crop) { say(state, 'That bed is already planted.'); return false; }
  if (bed.withered) { say(state, 'Clear the withered plant first (hand tool).'); return false; }
  if (state.season === 3) { say(state, 'The ground is frozen — nothing grows in Winter.'); return false; }
  if (!cropInSeason(crop, state.season)) {
    say(state, `${crop.name} only grows in ${crop.seasons.map((s) => ['Spring', 'Summer', 'Autumn', 'Winter'][s]).join(' & ')}.`);
    return false;
  }
  if ((state.seeds[crop.id] || 0) <= 0) { say(state, `No ${crop.name} seeds left — visit the Seed Shop.`); return false; }
  state.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.stage = 0;
  bed.moisture = Math.max(bed.moisture, 30);
  bed.withered = false;
  floatText(state, bedCenter(i).x, bedCenter(i).y - 10, `${crop.name} seed`, '#d8f7a0');
  return true;
}

/** Water bed i with the can. Returns true when water was poured. */
export function waterBed(state, i) {
  const bed = state.beds[i];
  if (state.water < WATER_PER_BED) { say(state, 'The can is empty — refill at the pond!'); return false; }
  if (bed.moisture >= 98) { say(state, 'That bed is soaked already.'); return false; }
  state.water -= WATER_PER_BED;
  bed.moisture = Math.min(100, bed.moisture + 45);
  const c = bedCenter(i);
  for (let k = 0; k < 14; k++) {
    state.drops.push({
      x: c.x - 30 + state.rng() * 60,
      y: c.y - 46,
      vy: 60 + state.rng() * 90,
      life: 0.7 + state.rng() * 0.4,
    });
  }
  return true;
}

/** Harvest / clear / shoo with the hand tool on bed i. */
export function handBed(state, i) {
  const bed = state.beds[i];
  const c = bedCenter(i);
  if (bed.snail) {
    bed.snail = false;
    state.snails = state.snails.filter((s) => s.bed !== i);
    floatText(state, c.x, c.y - 12, 'Shoo!', '#ffe9a8');
    say(state, 'Snail shooed away.');
    return true;
  }
  if (bed.weed) {
    bed.weed = false;
    floatText(state, c.x, c.y - 12, 'Weed pulled', '#c9f2c0');
    return true;
  }
  if (bed.withered) {
    bed.crop = null;
    bed.stage = 0;
    bed.withered = false;
    floatText(state, c.x, c.y - 12, 'Cleared', '#e8e8e8');
    return true;
  }
  if (bed.crop && bed.stage >= 4) {
    const crop = cropById(bed.crop);
    state.basket[crop.id] = (state.basket[crop.id] || 0) + crop.yield;
    state.harvestedTotal += crop.yield;
    floatText(state, c.x, c.y - 14, `+${crop.yield} ${crop.name}`, '#ffd94d');
    bed.crop = null;
    bed.stage = 0;
    bed.moisture = Math.max(bed.moisture - 10, 15);
    return true;
  }
  if (bed.crop) { say(state, 'Not ripe yet — water it and wait for tomorrow.'); return false; }
  say(state, 'Empty bed. Pick a seed (keys 1–6) and plant it.');
  return false;
}

/** Refill the watering can at the pond. */
export function refillCan(state) {
  if (state.water >= CAN_CAPACITY) { say(state, 'The can is already full.'); return false; }
  state.water = CAN_CAPACITY;
  floatText(state, state.gardener.x, state.gardener.y - 34, 'Can refilled!', '#9fd8ff');
  say(state, 'Can refilled at the pond.');
  return true;
}

/** Sell the whole Harvest Basket at the market stall. */
export function sellBasket(state) {
  const ids = Object.keys(state.basket).filter((id) => state.basket[id] > 0);
  if (ids.length === 0) { say(state, 'Your basket is empty — harvest something first!'); return 0; }
  let total = 0;
  for (const id of ids) {
    const crop = cropById(id);
    total += state.basket[id] * sellPriceToday(state, crop);
    state.basket[id] = 0;
  }
  state.coins += total;
  state.seasonEarnings += total;
  state.totalEarnings += total;
  state.soldTotal += total;
  const stall = marketRect();
  floatText(state, stall.x + stall.w / 2, stall.y - 8, `+${total} coins${state.season === 3 ? ' (Winter x2!)' : ''}`, '#ffd94d');
  say(state, `Sold the basket for ${total} coins${state.season === 3 ? ' — Winter Market pays double!' : '.'}`);
  return total;
}

/** Buy one packet (5 seeds) of a crop from the Seed Shop. */
export function buySeeds(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedPrice) { say(state, `Not enough coins for ${crop.name} seeds (${crop.seedPrice}).`); return false; }
  state.coins -= crop.seedPrice;
  state.seeds[crop.id] = (state.seeds[crop.id] || 0) + 5;
  say(state, `Bought 5 ${crop.name} seeds for ${crop.seedPrice} coins.`);
  return true;
}

/** End the day: crops grow, weeds sprout, snails visit, weather rolls. */
export function sleepNight(state) {
  state.nightCount += 1;
  const frozen = state.season === 3;
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    bed.frozen = frozen;
    if (frozen) continue;
    if (bed.crop && !bed.withered) {
      const crop = cropById(bed.crop);
      if (cropInSeason(crop, state.season)) {
        if (bed.moisture > 25) {
          if (bed.stage < 4) bed.stage += 1;
        } else {
          bed.withered = true; // thirsty crops wither overnight
        }
      } else {
        bed.withered = true; // out-of-season plants die off
      }
    }
    bed.moisture = Math.max(0, bed.moisture - 35);
    if (!bed.crop && state.rng() < 0.16) bed.weed = true; // weeds sprout overnight
    if (bed.crop && bed.stage < 4 && state.rng() < 0.10) {
      bed.snail = true;
      state.snails.push({ bed: i, x: 0, y: 0, dir: 1 });
    }
  }
  // Snails nibble: a snail on a bed sets its plant back one stage.
  for (const snail of state.snails) {
    const bed = state.beds[snail.bed];
    if (bed.crop && bed.stage > 0) bed.stage -= 1;
  }
  state.snails = state.snails.filter((s) => state.beds[s.bed].snail);

  // Advance the calendar.
  state.day += 1;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.season = (state.season + 1) % 4;
    if (state.season === 0) state.year += 1;
    state.seasonEarnings = 0;
    say(state, `A new season begins: ${['Spring', 'Summer', 'Autumn', 'Winter'][state.season]}!`);
  }
  rollWeather(state);
  if (state.weather === 'rain') {
    for (const bed of state.beds) bed.moisture = 100; // rain soaks every bed free
  }
  state.daylight = 1;
  return true;
}

/** Total pieces currently sitting in the Harvest Basket. */
export function basketCount(state) {
  return Object.values(state.basket).reduce((a, b) => a + b, 0);
}

/** Season goal progress, 0..1 (may exceed 1 when the goal is beaten). */
export function goalProgress(state) {
  return state.seasonEarnings / SEASON_GOAL;
}
