// input.js — keyboard and mouse for Sunpatch Garden.
//
// Keys move the gardener and pick tools; clicks act on beds, the pond and
// the stalls, or on buttons inside the shop / market panels. The module
// translates a canvas point into the logical 1280x800 stage first.

import { CROPS } from './crops.js';
import {
  bedAt, buySeeds, handBed, marketRect, plantSeed, pondRect, refillCan,
  sellBasket, shopRect, sleepNight, waterBed,
} from './state.js';
import {
  ensureAudio, setMuted, soundClick, soundCoins, soundError, soundHarvest,
  soundNight, soundPlant, soundShoo, soundWater,
} from './audio.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

/** Keys currently held down (KeyW, ArrowUp, ...). */
export const keysHeld = new Set();

/** Convert a mouse event's client position to stage coordinates. */
export function toStage(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

/** Wire keyboard and mouse listeners onto the canvas. */
export function attachInput(canvas, state) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keysHeld.add(event.code);
    handleKey(state, event);
  });
  window.addEventListener('keyup', (event) => {
    keysHeld.delete(event.code);
  });
  canvas.addEventListener('mousedown', (event) => {
    ensureAudio();
    const p = toStage(canvas, event);
    handleClick(state, p.x, p.y);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

/** Move the gardener from the held keys; call every frame. */
export function updateMovement(state, dt) {
  if (state.screen !== 'play') return;
  const speed = 260;
  let dx = 0;
  let dy = 0;
  if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) dx -= 1;
  if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) dx += 1;
  if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) dy -= 1;
  if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) dy += 1;
  if (dx === 0 && dy === 0) {
    state.gardener.walking = false;
    return;
  }
  const len = Math.hypot(dx, dy);
  state.gardener.x += (dx / len) * speed * dt;
  state.gardener.y += (dy / len) * speed * dt;
  state.gardener.x = Math.max(30, Math.min(VIEW_W - 30, state.gardener.x));
  state.gardener.y = Math.max(560, Math.min(VIEW_H - 30, state.gardener.y));
  state.gardener.dir = dx !== 0 ? Math.sign(dx) : state.gardener.dir;
  state.gardener.walking = true;
  // Walking into the pond refills the can.
  const pond = pondRect();
  if (
    state.gardener.x > pond.x - 10 && state.gardener.x < pond.x + pond.w + 10 &&
    state.gardener.y > pond.y - 10 && state.gardener.y < pond.y + pond.h + 10
  ) {
    if (refillCan(state)) soundWater();
  }
}

function handleKey(state, event) {
  const code = event.code;
  if (code === 'Enter') {
    if (state.screen === 'title' || state.screen === 'over') {
      state.screen = 'play';
      soundClick();
    }
    return;
  }
  if (code === 'KeyM') {
    state.muted = setMuted(!state.muted);
    return;
  }
  if (state.screen === 'title') return;
  if (code === 'KeyP') {
    if (state.screen === 'play') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'play';
    soundClick();
    return;
  }
  if (code === 'Escape') {
    if (state.screen === 'shop' || state.screen === 'market') state.screen = 'play';
    return;
  }
  if (state.screen !== 'play') return;
  if (code === 'KeyN') {
    sleepNight(state);
    soundNight();
    return;
  }
  if (code === 'KeyC') {
    state.tool = 'can';
    soundClick();
    return;
  }
  if (code === 'KeyV') {
    state.tool = 'hand';
    soundClick();
    return;
  }
  if (code === 'KeyB') {
    state.screen = 'shop';
    soundClick();
    return;
  }
  if (code >= 'Digit1' && code <= 'Digit6') {
    const crop = CROPS[Number(code.slice(5)) - 1];
    if (crop) {
      state.tool = `seed:${crop.id}`;
      soundClick();
    }
  }
}

function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function handleClick(state, x, y) {
  if (state.screen === 'title') {
    state.screen = 'play';
    soundClick();
    return;
  }
  if (state.screen === 'paused') {
    state.screen = 'play';
    return;
  }
  if (state.screen === 'shop') {
    handleShopClick(state, x, y);
    return;
  }
  if (state.screen === 'market') {
    handleMarketClick(state, x, y);
    return;
  }
  if (state.screen !== 'play') return;

  // Tool-belt slots along the bottom.
  if (y >= 736 && y <= 788) {
    const slots = ['can', 'hand', ...CROPS.map((c) => `seed:${c.id}`)];
    const index = Math.floor((x - 20) / 104);
    if (index >= 0 && index < slots.length && x >= 20 && x < 20 + slots.length * 104) {
      state.tool = slots[index];
      soundClick();
      return;
    }
    // Sell button.
    if (x >= 1120 && x <= 1260) {
      if (sellBasket(state) > 0) soundCoins();
      else soundError();
      return;
    }
  }

  // The pond refills the can.
  if (pointIn(pondRect(), x, y)) {
    if (refillCan(state)) soundWater();
    else soundError();
    return;
  }
  // The stalls open their panels.
  if (pointIn(shopRect(), x, y)) {
    state.screen = 'shop';
    soundClick();
    return;
  }
  if (pointIn(marketRect(), x, y)) {
    state.screen = 'market';
    soundClick();
    return;
  }

  // A bed: the selected tool decides what happens.
  const bed = bedAt(state, x, y);
  if (bed >= 0) {
    if (state.tool === 'can') {
      if (waterBed(state, bed)) soundWater();
      else soundError();
    } else if (state.tool === 'hand') {
      const before = JSON.stringify(state.basket);
      const hadSnail = state.beds[bed].snail;
      if (handBed(state, bed)) {
        if (hadSnail) soundShoo();
        else if (JSON.stringify(state.basket) !== before) soundHarvest();
        else soundClick();
      } else soundError();
    } else if (state.tool.startsWith('seed:')) {
      if (plantSeed(state, bed)) soundPlant();
      else soundError();
    }
  }
}

function handleShopClick(state, x, y) {
  // Click outside the panel closes it.
  if (x < 340 || x > 940 || y < 150 || y > 590) {
    state.screen = 'play';
    return;
  }
  // One row per crop, starting at y=248, 52px apart.
  for (let i = 0; i < CROPS.length; i++) {
    const rowY = 248 + i * 52;
    if (y >= rowY && y <= rowY + 44 && x >= 370 && x <= 910) {
      if (buySeeds(state, CROPS[i].id)) soundCoins();
      else soundError();
      return;
    }
  }
}

function handleMarketClick(state, x, y) {
  if (x < 340 || x > 940 || y < 150 || y > 590) {
    state.screen = 'play';
    return;
  }
  // The SELL ALL button sits below the basket rows.
  const rows = CROPS.filter((c) => (state.basket[c.id] || 0) > 0).length;
  const btnY = 248 + rows * 48 + 6;
  if (rows > 0 && y >= btnY && y <= btnY + 44 && x >= 370 && x <= 910) {
    if (sellBasket(state) > 0) soundCoins();
    else soundError();
  }
}
