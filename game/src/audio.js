// audio.js — tiny synthesized sounds for Sunpatch Garden.
//
// No audio files: every sound is a few oscillators and a noise burst through
// the Web Audio API. The context is created on the first user gesture, so
// the game stays silent (and error-free) until the player interacts.

let ctx = null;
let muted = false;

/** Create (or reuse) the AudioContext. Safe to call before any gesture. */
export function ensureAudio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Mute or unmute every sound. Returns the new muted state. */
export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

/** A short sine blip that slides from `from` Hz to `to` Hz. */
function blip(from, to, seconds, volume, when = 0) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac || ac.state === 'suspended') return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

/** A burst of filtered noise, for splashes and pops. */
function noiseBurst(seconds, volume, cutoff) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac || ac.state === 'suspended') return;
  const t0 = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

/** Planting a seed: a soft low plip. */
export function soundPlant() {
  blip(320, 180, 0.12, 0.16);
}

/** Watering: a splash of noise plus a falling plip. */
export function soundWater() {
  noiseBurst(0.18, 0.2, 1200);
  blip(520, 240, 0.16, 0.1, 0.02);
}

/** Harvesting: a happy pop. */
export function soundHarvest() {
  blip(440, 880, 0.1, 0.18);
  blip(660, 990, 0.1, 0.12, 0.07);
}

/** Coins at the market: two bright chimes. */
export function soundCoins() {
  blip(1180, 1180, 0.09, 0.16);
  blip(1560, 1560, 0.14, 0.16, 0.09);
}

/** A click on a button or a packet. */
export function soundClick() {
  blip(700, 500, 0.06, 0.1);
}

/** Something went wrong (no seeds, out of season, empty can). */
export function soundError() {
  blip(180, 120, 0.16, 0.14);
}

/** Night falls and a new day begins: a gentle two-note lullaby. */
export function soundNight() {
  blip(392, 392, 0.22, 0.12);
  blip(523, 523, 0.3, 0.12, 0.22);
}

/** A snail being shooed: a quick squeak. */
export function soundShoo() {
  blip(900, 1400, 0.08, 0.1);
}
