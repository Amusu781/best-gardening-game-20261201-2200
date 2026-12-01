// state.js — the whole game state for Sunpatch Hollow, plus the
// deterministic staged states used for screenshots (?shot=cover etc).
// Nothing here touches the DOM; render.js draws whatever state holds.

import { CROPS } from './crops.js';

export const BEDS = 5;
export const PLOTS_PER_BED = 6;
export const GOAL_COINS = 600;
export const START_COINS = 50;

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 40, ripe: false };
}

export function newGame() {
  const beds = [];
  for (let b = 0; b < BEDS; b++) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(emptyPlot());
    beds.push({ plots, locked: b === BEDS - 1 });
  }
  return {
    day: 1,
    coins: START_COINS,
    earned: 0,
    tool: 'can',
    selectedSeed: 'radish',
    seeds: { radish: 4, lettuce: 4, peas: 3, carrot: 3, tomato: 2, sunflower: 2 },
    harvest: {},
    beds,
    upgrades: { sprinkler: false, compost: false, extraBed: false, goldenCan: false },
    message: 'Welcome to Sunpatch Hollow! Pick a seed, plant it, water it with the can.',
    log: [],
    over: false,
    won: false,
    muted: false,
    hover: null,
    shopOpen: false,
  };
}

export function seedsOwned(state) {
  return CROPS.reduce((n, c) => n + (state.seeds[c.id] || 0), 0);
}

export function harvestCount(state) {
  return Object.values(state.harvest).reduce((n, v) => n + v, 0);
}

export function plantedCount(state) {
  let n = 0;
  for (const bed of state.beds) for (const p of bed.plots) if (p.crop) n++;
  return n;
}

// --- deterministic staged states for screenshots ---------------------------
// Each stage builds a mid-play garden from fixed data (no randomness), so a
// screenshot is the same every time it is taken.

function plantAt(state, bed, plot, cropId, growth, moisture) {
  const p = state.beds[bed].plots[plot];
  p.crop = cropId;
  p.growth = growth;
  p.moisture = moisture;
  p.ripe = growth >= 99;
}

export function stagedState(kind) {
  const state = newGame();
  state.coins = 214;
  state.earned = 164;
  state.seeds = { radish: 6, lettuce: 5, peas: 4, carrot: 6, tomato: 5, sunflower: 3, corn: 4, pumpkin: 2, moonberry: 1 };
  state.harvest = { radish: 8, lettuce: 6, carrot: 5, tomato: 3 };

  if (kind === 'cover') {
    // Day 12, Summer: beds at every growth stage, can in hand.
    state.day = 12;
    state.tool = 'can';
    state.selectedSeed = 'tomato';
    plantAt(state, 0, 0, 'radish', 99, 70);
    plantAt(state, 0, 1, 'radish', 60, 80);
    plantAt(state, 0, 2, 'lettuce', 30, 55);
    plantAt(state, 0, 3, 'peas', 15, 40);
    plantAt(state, 0, 4, 'carrot', 85, 75);
    plantAt(state, 0, 5, 'carrot', 45, 60);
    plantAt(state, 1, 0, 'tomato', 99, 65);
    plantAt(state, 1, 1, 'tomato', 70, 85);
    plantAt(state, 1, 2, 'sunflower', 50, 70);
    plantAt(state, 1, 3, 'sunflower', 25, 45);
    plantAt(state, 1, 4, 'corn', 55, 80);
    plantAt(state, 1, 5, 'corn', 20, 35);
    plantAt(state, 2, 0, 'pumpkin', 40, 70);
    plantAt(state, 2, 1, 'pumpkin', 15, 50);
    plantAt(state, 2, 2, 'moonberry', 65, 75);
    plantAt(state, 2, 3, 'moonberry', 30, 55);
    plantAt(state, 2, 4, 'squash', 80, 70);
    plantAt(state, 2, 5, 'cabbage', 45, 60);
    plantAt(state, 3, 0, 'radish', 99, 60);
    plantAt(state, 3, 1, 'lettuce', 99, 65);
    plantAt(state, 3, 2, 'peas', 70, 75);
    state.message = 'Summer sun! Water the thirsty beds — tomatoes pay double in season.';
  } else if (kind === 'harvest') {
    // Day 19, Autumn: a big ripe harvest, hand tool ready.
    state.day = 19;
    state.tool = 'harvest';
    state.coins = 386;
    state.earned = 336;
    state.harvest = { radish: 12, lettuce: 9, carrot: 8, tomato: 6, pumpkin: 2 };
    plantAt(state, 0, 0, 'pumpkin', 99, 55);
    plantAt(state, 0, 1, 'pumpkin', 99, 60);
    plantAt(state, 0, 2, 'squash', 99, 50);
    plantAt(state, 0, 3, 'squash', 99, 55);
    plantAt(state, 0, 4, 'cabbage', 99, 65);
    plantAt(state, 0, 5, 'cabbage', 99, 60);
    plantAt(state, 1, 0, 'tomato', 99, 45);
    plantAt(state, 1, 1, 'corn', 99, 50);
    plantAt(state, 1, 2, 'corn', 85, 70);
    plantAt(state, 1, 3, 'sunflower', 99, 40);
    plantAt(state, 1, 4, 'carrot', 70, 75);
    plantAt(state, 1, 5, 'carrot', 40, 60);
    plantAt(state, 2, 0, 'moonberry', 99, 55);
    plantAt(state, 2, 1, 'pumpkin', 60, 70);
    plantAt(state, 2, 2, 'pumpkin', 30, 65);
    plantAt(state, 2, 3, 'squash', 55, 70);
    plantAt(state, 3, 0, 'turnip', 45, 60);
    plantAt(state, 3, 1, 'turnip', 20, 50);
    state.message = 'Autumn harvest! Ripe crops glow — click them to gather the bounty.';
  } else if (kind === 'winter') {
    // Day 24, Winter: frost turnips growing, snow-dusted beds, sprinkler owned.
    state.day = 24;
    state.tool = 'seed';
    state.selectedSeed = 'turnip';
    state.coins = 452;
    state.earned = 402;
    state.upgrades.sprinkler = true;
    state.upgrades.compost = true;
    state.seeds = { turnip: 8, radish: 3, cabbage: 4, pumpkin: 2 };
    state.harvest = { pumpkin: 6, squash: 5, cabbage: 4, tomato: 3, corn: 2 };
    plantAt(state, 0, 0, 'turnip', 70, 65);
    plantAt(state, 0, 1, 'turnip', 45, 70);
    plantAt(state, 0, 2, 'turnip', 20, 55);
    plantAt(state, 0, 3, 'cabbage', 85, 60);
    plantAt(state, 0, 4, 'cabbage', 50, 65);
    plantAt(state, 1, 0, 'turnip', 99, 50);
    plantAt(state, 1, 1, 'turnip', 60, 70);
    plantAt(state, 1, 2, 'pumpkin', 90, 45);
    plantAt(state, 2, 0, 'squash', 75, 60);
    plantAt(state, 2, 1, 'squash', 40, 65);
    plantAt(state, 3, 0, 'turnip', 30, 55);
    plantAt(state, 3, 1, 'radish', 99, 40);
    state.message = 'Winter frost! Only frost turnips thrive — the sprinkler keeps beds watered.';
  } else if (kind === 'shop') {
    // Day 8, Summer: shop panel open, upgrades on display, extra bed bought.
    state.day = 8;
    state.tool = 'can';
    state.coins = 298;
    state.earned = 248;
    state.shopOpen = true;
    state.upgrades.extraBed = true;
    state.upgrades.sprinkler = true;
    plantAt(state, 0, 0, 'radish', 99, 70);
    plantAt(state, 0, 1, 'lettuce', 60, 75);
    plantAt(state, 0, 2, 'peas', 40, 60);
    plantAt(state, 0, 3, 'carrot', 85, 70);
    plantAt(state, 1, 0, 'tomato', 70, 80);
    plantAt(state, 1, 1, 'tomato', 35, 55);
    plantAt(state, 1, 2, 'sunflower', 50, 65);
    plantAt(state, 1, 3, 'corn', 25, 50);
    plantAt(state, 2, 0, 'corn', 55, 70);
    plantAt(state, 2, 1, 'moonberry', 30, 60);
    plantAt(state, 3, 0, 'radish', 45, 65);
    plantAt(state, 3, 1, 'carrot', 60, 70);
    plantAt(state, 4, 0, 'lettuce', 80, 70);
    plantAt(state, 4, 1, 'peas', 55, 65);
    plantAt(state, 4, 2, 'sunflower', 20, 50);
    state.message = 'Shop open! Sprinkler waters every bed each morning — compost speeds growth.';
  }
  return state;
}
