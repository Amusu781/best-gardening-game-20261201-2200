// crops.js — the crop catalogue for Sunpatch Hollow.
// Every crop has its own growth schedule, home season, seed price and
// harvest value, so fast sprouts and slow high-value crops are a real choice.

export const CROPS = [
  { id: 'radish',    name: 'Radish',     days: 2, season: 'spring', seed: 2,  value: 6,  color: '#e14b6a', leaf: '#3f9e4d' },
  { id: 'lettuce',   name: 'Lettuce',    days: 2, season: 'spring', seed: 3,  value: 7,  color: '#7dc242', leaf: '#5da32e' },
  { id: 'peas',      name: 'Pea Vine',   days: 3, season: 'spring', seed: 4,  value: 10, color: '#4caf50', leaf: '#2e7d32' },
  { id: 'carrot',    name: 'Carrot',     days: 3, season: 'summer', seed: 5,  value: 12, color: '#ef7d1a', leaf: '#3f9e4d' },
  { id: 'sunflower', name: 'Sunflower',  days: 4, season: 'summer', seed: 7,  value: 20, color: '#f7c531', leaf: '#3f9e4d' },
  { id: 'tomato',    name: 'Tomato',     days: 4, season: 'summer', seed: 8,  value: 18, color: '#d9382b', leaf: '#2e7d32' },
  { id: 'corn',      name: 'Corn',       days: 5, season: 'summer', seed: 10, value: 24, color: '#f2d13d', leaf: '#5da32e' },
  { id: 'cabbage',   name: 'Cabbage',    days: 5, season: 'autumn', seed: 10, value: 26, color: '#8fbf6f', leaf: '#5da32e' },
  { id: 'squash',    name: 'Squash',     days: 6, season: 'autumn', seed: 12, value: 32, color: '#e8960f', leaf: '#2e7d32' },
  { id: 'turnip',    name: 'Frost Turnip', days: 6, season: 'winter', seed: 13, value: 34, color: '#e8e4f0', leaf: '#7a6fb0' },
  { id: 'pumpkin',   name: 'Pumpkin',    days: 7, season: 'autumn', seed: 15, value: 40, color: '#e86a10', leaf: '#2e7d32' },
  { id: 'moonberry', name: 'Moonberry',  days: 8, season: 'summer', seed: 20, value: 55, color: '#7b4fd0', leaf: '#3f9e4d' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

// Growth points a crop needs before it is ripe: two points per day of schedule.
export function growthNeeded(crop) {
  return crop.days * 2;
}

// Sell price of one harvested unit, with the in-season bonus applied.
export function sellPrice(crop, seasonId) {
  return crop.season === seasonId ? Math.round(crop.value * 1.5) : crop.value;
}
