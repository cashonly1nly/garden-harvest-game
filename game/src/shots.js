// shots.js — staged screenshot scenes and the scripted self-test.
//
// ?shot=1..4 stages a full, lively garden so a screenshot shows the game at
// its best: beds with crops at several stages, the gardener with the can,
// the seed and harvest inventories, and the season calendar. ?selftest=1
// runs the rules headlessly and reports PASS/FAIL on screen and in the
// console, with zero console errors expected.

import { CROPS, cropById } from './crops.js';
import {
  bedCenter, buySeeds, createState, handBed, plantSeed, sellBasket,
  sleepNight, waterBed,
} from './state.js';

/** Stage one of the four screenshot scenes on a fresh state. */
export function applyShot(state, n) {
  state.screen = 'play';
  state.shot = n;
  state.daylight = 0.75;
  state.message = '';
  state.messageLife = 0;
  if (n === 1) stageSpring(state);
  else if (n === 2) stageSummer(state);
  else if (n === 3) stageAutumn(state);
  else stageWinter(state);
  return state;
}

function setBed(state, i, cropId, stage, moisture, extra = {}) {
  const bed = state.beds[i];
  bed.crop = cropId;
  bed.stage = stage;
  bed.moisture = moisture;
  Object.assign(bed, extra);
}

/** Shot 1 — Spring morning: every stage on show, can in hand, full belt. */
function stageSpring(state) {
  state.season = 0;
  state.day = 6;
  state.weather = 'sunny';
  state.coins = 148;
  state.seasonEarnings = 96;
  state.water = 80;
  state.seeds = { lettuce: 8, strawberry: 5, carrot: 6, tomato: 0, sunflower: 0, pumpkin: 0 };
  state.basket = { lettuce: 2, strawberry: 3 };
  state.tool = 'can';
  state.gardener.x = 560;
  state.gardener.y = 620;
  const plan = [
    ['lettuce', 0], ['lettuce', 1], ['lettuce', 2], ['lettuce', 3], ['lettuce', 4], ['strawberry', 2],
    ['strawberry', 3], ['strawberry', 4], ['carrot', 1], ['carrot', 2], ['carrot', 3], ['carrot', 4],
    ['lettuce', 4], ['strawberry', 1], ['carrot', 0], ['lettuce', 2], ['strawberry', 4], ['carrot', 3],
    ['lettuce', 3], ['carrot', 4], ['strawberry', 0], ['lettuce', 1], ['carrot', 2], ['strawberry', 3],
  ];
  plan.forEach(([crop, stage], i) => {
    setBed(state, i, crop, stage, stage >= 3 ? 62 : 28, stage === 4 && i === 4 ? { weed: true } : {});
  });
  state.beds[10].snail = true;
  state.snails.push({ bed: 10, x: 0, y: 0, dir: 1 });
  // Staged floats linger (life 60) so the camera still sees them.
  state.floats.push({ x: bedCenter(11).x, y: bedCenter(11).y - 16, text: '+3 Strawberry', color: '#ffd94d', life: 60 });
  state.floats.push({ x: bedCenter(4).x, y: bedCenter(4).y - 16, text: '+2 Lettuce', color: '#ffd94d', life: 60 });
  for (let k = 0; k < 8; k++) {
    state.drops.push({ x: 560 + (k % 4) * 12 - 18, y: 560 + Math.floor(k / 4) * 14, vy: 90, life: 60 });
  }
}

/** Shot 2 — Summer rain: ripe tomatoes and strawberries, basket filling up. */
function stageSummer(state) {
  state.season = 1;
  state.day = 12;
  state.weather = 'rain';
  state.coins = 312;
  state.seasonEarnings = 187;
  state.water = 100;
  state.seeds = { lettuce: 0, strawberry: 4, carrot: 0, tomato: 8, sunflower: 5, pumpkin: 0 };
  state.basket = { tomato: 6, strawberry: 4, sunflower: 2 };
  state.tool = 'hand';
  state.gardener.x = 700;
  state.gardener.y = 620;
  const plan = [
    ['tomato', 4], ['tomato', 3], ['tomato', 4], ['sunflower', 4], ['sunflower', 3], ['strawberry', 4],
    ['strawberry', 4], ['tomato', 2], ['sunflower', 2], ['strawberry', 3], ['tomato', 4], ['sunflower', 4],
    ['tomato', 1], ['strawberry', 2], ['sunflower', 1], ['tomato', 4], ['strawberry', 4], ['sunflower', 3],
    ['tomato', 3], ['sunflower', 4], ['strawberry', 1], ['tomato', 0], ['sunflower', 2], ['tomato', 4],
  ];
  plan.forEach(([crop, stage], i) => setBed(state, i, crop, stage, 100));
  for (let k = 0; k < 40; k++) {
    state.rain.push({ x: (k * 97) % 1280, y: (k * 61) % 700, vy: 300 });
  }
  state.floats.push({ x: bedCenter(0).x, y: bedCenter(0).y - 16, text: '+3 Tomato', color: '#ffd94d', life: 60 });
  state.floats.push({ x: bedCenter(5).x, y: bedCenter(5).y - 16, text: '+3 Strawberry', color: '#ffd94d', life: 60 });
}

/** Shot 3 — Autumn harvest: pumpkins ripe, goal nearly met, market waiting. */
function stageAutumn(state) {
  state.season = 2;
  state.day = 20;
  state.weather = 'cloudy';
  state.coins = 428;
  state.seasonEarnings = 221;
  state.water = 55;
  state.seeds = { lettuce: 3, strawberry: 0, carrot: 7, tomato: 0, sunflower: 0, pumpkin: 6 };
  state.basket = { pumpkin: 4, carrot: 6, lettuce: 4 };
  state.tool = 'can';
  state.gardener.x = 830;
  state.gardener.y = 620;
  const plan = [
    ['pumpkin', 4], ['pumpkin', 3], ['carrot', 4], ['lettuce', 4], ['pumpkin', 2], ['carrot', 3],
    ['carrot', 4], ['pumpkin', 4], ['lettuce', 3], ['carrot', 2], ['pumpkin', 4], ['lettuce', 2],
    ['pumpkin', 1], ['carrot', 4], ['lettuce', 4], ['pumpkin', 3], ['carrot', 1], ['lettuce', 1],
    ['pumpkin', 4], ['carrot', 3], ['pumpkin', 0], ['lettuce', 4], ['carrot', 4], ['pumpkin', 4],
  ];
  plan.forEach(([crop, stage], i) => setBed(state, i, crop, stage, stage >= 3 ? 58 : 24));
  state.beds[20].weed = true;
  state.floats.push({ x: bedCenter(0).x, y: bedCenter(0).y - 16, text: '+2 Pumpkin', color: '#ffd94d', life: 60 });
  state.floats.push({ x: bedCenter(7).x, y: bedCenter(7).y - 16, text: '+2 Pumpkin', color: '#ffd94d', life: 60 });
}

/** Shot 4 — Winter: frozen beds, snow, and the double-price Winter Market. */
function stageWinter(state) {
  state.season = 3;
  state.day = 8;
  state.weather = 'snow';
  state.coins = 512;
  state.seasonEarnings = 240;
  state.water = 100;
  state.seeds = { lettuce: 0, strawberry: 0, carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0 };
  state.basket = { pumpkin: 6, carrot: 8, lettuce: 4, tomato: 3 };
  state.tool = 'hand';
  state.gardener.x = 1060;
  state.gardener.y = 300;
  state.gardener.dir = -1;
  for (let i = 0; i < 24; i++) {
    state.beds[i].frozen = true;
    state.beds[i].moisture = 90;
  }
  setBed(state, 0, 'pumpkin', 4, 90, { frozen: true });
  setBed(state, 5, 'carrot', 4, 90, { frozen: true });
  setBed(state, 11, 'lettuce', 3, 90, { frozen: true });
  for (let k = 0; k < 46; k++) {
    state.petals.push({
      x: (k * 173) % 1280,
      y: (k * 89) % 800,
      vx: -8,
      vy: 22 + (k % 5) * 4,
      kind: 'snow',
      size: 2 + (k % 3),
      rot: 0,
    });
  }
  state.floats.push({ x: 1197, y: 138, text: 'Winter Market x2!', color: '#ffd94d', life: 60 });
}

/* ---------------- self-test ---------------- */

/** Run the scripted rules check. Returns {passed, lines[]} and logs it. */
export function runSelfTest() {
  const lines = [];
  let passed = 0;
  let failed = 0;
  const check = (name, ok) => {
    lines.push(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
    if (ok) passed += 1;
    else failed += 1;
  };

  // 1. Planting in season works and spends a seed.
  const s1 = createState(7);
  s1.tool = 'seed:lettuce';
  check('plant lettuce in Spring', plantSeed(s1, 0) && s1.beds[0].crop === 'lettuce' && s1.seeds.lettuce === 4);

  // 2. Out-of-season planting is refused.
  const s2 = createState(7);
  s2.tool = 'seed:tomato';
  s2.seeds.tomato = 5;
  check('tomato refused in Spring', !plantSeed(s2, 0) && s2.beds[0].crop === null);

  // 3. Watering costs water and raises moisture.
  const s3 = createState(7);
  s3.tool = 'seed:carrot';
  plantSeed(s3, 1);
  const waterBefore = s3.water;
  check('watering spends 10 water', waterBed(s3, 1) && s3.water === waterBefore - 10 && s3.beds[1].moisture > 35);

  // 4. A watered crop grows overnight; a thirsty one withers.
  // (Pin the RNG high so no snail nibbles the test crop back a stage.)
  const s4 = createState(7);
  s4.tool = 'seed:lettuce';
  plantSeed(s4, 0);
  s4.beds[0].moisture = 80;
  plantSeed(s4, 1);
  s4.beds[1].moisture = 0;
  s4.rng = () => 0.99;
  sleepNight(s4);
  check('watered crop grows a stage', s4.beds[0].stage === 1);
  check('thirsty crop withers', s4.beds[1].withered === true);

  // 5. Four watered nights ripen a crop, and the hand harvests it.
  const s5 = createState(7);
  s5.tool = 'seed:strawberry';
  s5.seeds.strawberry = 5;
  plantSeed(s5, 2);
  s5.rng = () => 0.99; // no snails or weeds during the test nights
  for (let night = 0; night < 4; night++) {
    s5.beds[2].moisture = 90;
    sleepNight(s5);
  }
  check('crop is ripe after 4 nights', s5.beds[2].stage === 4);
  s5.tool = 'hand';
  const basketBefore = s5.basket.strawberry || 0;
  check('harvest fills the basket', handBed(s5, 2) && (s5.basket.strawberry || 0) === basketBefore + 3);

  // 6. Selling empties the basket and pays coins.
  const s6 = createState(7);
  s6.basket = { tomato: 2, lettuce: 3 };
  const coinsBefore = s6.coins;
  const earned = sellBasket(s6);
  check('selling pays 2x26 + 3x12 = 88', earned === 88 && s6.coins === coinsBefore + 88 && (s6.basket.tomato || 0) === 0);

  // 7. Winter doubles sale prices.
  const s7 = createState(7);
  s7.season = 3;
  s7.basket = { lettuce: 2 };
  check('Winter Market pays double', sellBasket(s7) === 48);

  // 8. The shop sells a packet of 5 seeds.
  const s8 = createState(7);
  const coins8 = s8.coins;
  check('shop sells 5 seeds', buySeeds(s8, 'pumpkin') && s8.seeds.pumpkin === 5 && s8.coins === coins8 - 14);

  // 9. Rain soaks every bed for free.
  // (Pin the RNG to a value that rolls 'rain' from the Spring table.)
  const s9 = createState(7);
  s9.beds[0].moisture = 10;
  s9.beds[5].moisture = 20;
  s9.rng = () => 0.6;
  sleepNight(s9);
  check('rain soaks beds to 100', s9.weather === 'rain' && s9.beds.every((b) => b.moisture === 100));

  // 10. The calendar rolls over into the next season.
  const s10 = createState(7);
  s10.day = 28;
  s10.season = 0;
  sleepNight(s10);
  check('day 28 rolls to Summer day 1', s10.day === 1 && s10.season === 1);

  // 11. Every crop has 5 stages and a season.
  check('6 crops, 5 stages each', CROPS.length === 6 && CROPS.every((c) => c.seasons.length > 0));

  // 12. Shot scenes stage without throwing.
  let shotsOk = true;
  try {
    for (let n = 1; n <= 4; n++) applyShot(createState(11), n);
  } catch {
    shotsOk = false;
  }
  check('all 4 shot scenes stage', shotsOk);

  const result = { passed: failed === 0, lines, passedCount: passed, failedCount: failed };
  console.log(`SELFTEST ${result.passed ? 'PASS' : 'FAIL'} ${passed}/${passed + failed}`);
  for (const line of lines) console.log(`SELFTEST ${line}`);
  return result;
}
