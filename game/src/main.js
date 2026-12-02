// main.js — bootstrap and game loop for Sunpatch Garden.
//
// Sizes the canvas to the window, runs the frame loop, drains daylight,
// spawns drifting petals/leaves/snow and rain, and ages the floating text
// and water droplets. Query params: ?shot=1..4 stages a screenshot scene,
// ?selftest=1 runs the scripted rules check, ?seed=N picks the RNG seed.

import { createState, sleepNight } from './state.js';
import { drawGame, VIEW_W, VIEW_H } from './render.js';
import { attachInput, updateMovement } from './input.js';
import { applyShot, runSelfTest } from './shots.js';
import { ensureAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
// Deep links also work from the fragment (handy for file:// URLs, where a
// query string would be part of the file name): #shot=2&selftest=1.
const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
const param = (name) => params.get(name) ?? hashParams.get(name);
const seedParam = Number(param('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 20261201;
const state = createState(seed);
window.__sunpatch = state; // handy for debugging in the console

/** Fit the 1280x800 stage into the window while keeping its shape. */
function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
}
window.addEventListener('resize', resize);
resize();

attachInput(canvas, state);

// Screenshot scenes: stage the garden, then keep it still for the camera.
const shotParam = Number(param('shot'));
if (shotParam >= 1 && shotParam <= 4) {
  applyShot(state, shotParam);
  document.title = `Sunpatch Garden — shot ${shotParam}`;
}

// Self-test: run the rules, draw the verdict, and announce it in the title.
if (param('selftest') === '1') {
  state.screen = 'play';
  state.selftest = runSelfTest();
  document.title = state.selftest.passed ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  if (statusEl) statusEl.textContent = state.selftest.passed ? 'Self-test passed.' : 'Self-test failed.';
}

/** Spawn one ambient drifter: petal, leaf or snowflake, by season. */
function spawnDrifter() {
  const kind = state.season === 3 ? 'snow' : state.season === 2 ? 'leaf' : 'petal';
  state.petals.push({
    x: state.rng() * VIEW_W,
    y: -10,
    vx: (state.rng() - 0.5) * 24,
    vy: kind === 'snow' ? 26 + state.rng() * 20 : 16 + state.rng() * 18,
    kind,
    size: 3 + state.rng() * 4,
    rot: state.rng() * Math.PI * 2,
  });
  if (state.petals.length > 60) state.petals.shift();
}

let last = performance.now();
let drifterTimer = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = now / 1000;

  if (state.screen === 'play') {
    updateMovement(state, dt);
    // Daylight drains over about 3 minutes; at dusk the day ends itself.
    state.daylight = Math.max(0, state.daylight - dt / 180);
    if (state.daylight <= 0) {
      sleepNight(state);
      if (statusEl) statusEl.textContent = `Day ${state.day} of ${['Spring', 'Summer', 'Autumn', 'Winter'][state.season]}.`;
    }
    // Rain streaks while it rains.
    if (state.weather === 'rain') {
      for (let k = 0; k < 2; k++) {
        state.rain.push({ x: state.rng() * VIEW_W, y: -20, vy: 420 + state.rng() * 160 });
      }
    }
    // Ambient drifters.
    drifterTimer += dt;
    if (drifterTimer > 0.4) {
      drifterTimer = 0;
      spawnDrifter();
    }
  }

  // Age the particles, whatever the screen.
  for (const d of state.drops) {
    d.y += d.vy * dt;
    d.life -= dt;
  }
  state.drops = state.drops.filter((d) => d.life > 0);
  for (const p of state.petals) {
    p.x += p.vx * dt + Math.sin(time + p.y * 0.02) * 8 * dt;
    p.y += p.vy * dt;
    p.rot += dt * 0.6;
  }
  state.petals = state.petals.filter((p) => p.y < VIEW_H + 12);
  for (const r of state.rain) {
    r.y += r.vy * dt;
    r.x -= r.vy * dt * 0.12;
  }
  state.rain = state.rain.filter((r) => r.y < VIEW_H + 20);
  for (const f of state.floats) {
    f.y -= 22 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  if (state.messageLife > 0) state.messageLife -= dt;

  // Snails crawl slowly across their bed.
  for (const s of state.snails) {
    s.x += s.dir * 6 * dt;
    if (s.x > 40) s.dir = -1;
    if (s.x < -40) s.dir = 1;
  }

  drawGame(ctx, state, time);
  requestAnimationFrame(frame);
}

// First gesture unlocks audio (browsers require it).
window.addEventListener('pointerdown', () => ensureAudio(), { once: true });
window.addEventListener('keydown', () => ensureAudio(), { once: true });

requestAnimationFrame(frame);
