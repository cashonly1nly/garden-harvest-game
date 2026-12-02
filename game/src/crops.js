// crops.js — the six crops of Sunpatch Garden: their seasons, prices and looks.
//
// Each crop grows through five stages (0 seed .. 4 ripe) and only grows in
// its own seasons. A packet holds 5 seeds. Yield is how many pieces one
// ripe plant drops into the Harvest Basket.

export const STAGES = ['Seed', 'Sprout', 'Young', 'Growing', 'Ripe'];

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export const CROPS = [
  {
    id: 'lettuce',
    name: 'Lettuce',
    seasons: [0, 2], // Spring, Autumn
    seedPrice: 6, // coins per packet of 5
    sellPrice: 12,
    yield: 2,
    daysPerStage: 1,
    leaf: '#7ec850',
    fruit: '#a8e063',
    accent: '#4c9a2a',
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    seasons: [0, 1], // Spring, Summer
    seedPrice: 10,
    sellPrice: 22,
    yield: 3,
    daysPerStage: 1,
    leaf: '#3f9e4d',
    fruit: '#e63946',
    accent: '#f4a7b9',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    seasons: [0, 2], // Spring, Autumn
    seedPrice: 8,
    sellPrice: 18,
    yield: 2,
    daysPerStage: 1,
    leaf: '#4caf50',
    fruit: '#ff7f2a',
    accent: '#ffb347',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    seasons: [1], // Summer
    seedPrice: 12,
    sellPrice: 26,
    yield: 3,
    daysPerStage: 1,
    leaf: '#2e8b57',
    fruit: '#d62828',
    accent: '#ff6b35',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    seasons: [1], // Summer
    seedPrice: 9,
    sellPrice: 20,
    yield: 1,
    daysPerStage: 1,
    leaf: '#558b2f',
    fruit: '#ffd60a',
    accent: '#8d5524',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    seasons: [2], // Autumn
    seedPrice: 14,
    sellPrice: 34,
    yield: 2,
    daysPerStage: 1,
    leaf: '#2f7d32',
    fruit: '#f4841c',
    accent: '#7b4b1d',
  },
];

/** True when the crop is allowed to grow in the given season index (0..3). */
export function cropInSeason(crop, seasonIndex) {
  return crop.seasons.includes(seasonIndex);
}

/** The season names a crop grows in, joined for labels. */
export function cropSeasonLabel(crop) {
  return crop.seasons.map((s) => SEASONS[s]).join(' & ');
}

/** Look a crop up by id; returns undefined for an unknown id. */
export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}
