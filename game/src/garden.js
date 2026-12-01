// garden.js — planting, watering, harvesting and the day cycle.
// Water and soil moisture carry between days: a bed watered today is still
// damp tomorrow, and crops only grow on days they were moist enough.

import { cropById, growthNeeded, sellPrice } from './crops.js';
import { seasonForDay, TOTAL_DAYS } from './seasons.js';
import { GOAL_COINS } from './state.js';

export const MOISTURE_GROWTH_FLOOR = 30;
export const WATER_AMOUNT = 50;
export const GOLDEN_WATER_AMOUNT = 80;
export const DAILY_DRYING = 25;
export const SPRINKLER_AMOUNT = 40;

export function waterAmount(state) {
  return state.upgrades.goldenCan ? GOLDEN_WATER_AMOUNT : WATER_AMOUNT;
}

// Plant the selected seed in an empty plot. Returns true when planted.
export function plantSeed(state, bedIndex, plotIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.locked) return false;
  const plot = bed.plots[plotIndex];
  if (!plot || plot.crop) return false;
  const cropId = state.selectedSeed;
  if ((state.seeds[cropId] || 0) <= 0) {
    state.message = `No ${cropById(cropId).name} seeds left — buy more in the shop!`;
    return false;
  }
  state.seeds[cropId]--;
  plot.crop = cropId;
  plot.growth = 0;
  plot.ripe = false;
  const crop = cropById(cropId);
  state.message = `Planted ${crop.name}. Keep it watered — ready in about ${crop.days} days.`;
  return true;
}

// Water a plot with the can in hand. Returns true when watered.
export function waterPlot(state, bedIndex, plotIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.locked) return false;
  const plot = bed.plots[plotIndex];
  if (!plot) return false;
  plot.moisture = Math.min(100, plot.moisture + waterAmount(state));
  state.message = plot.crop
    ? `Watered the ${cropById(plot.crop).name}. Soil is nice and damp now.`
    : 'Watered the soil. Plant a seed here while it is damp!';
  return true;
}

// Harvest a ripe crop into the harvest inventory. Returns the coins value or 0.
export function harvestPlot(state, bedIndex, plotIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.locked) return 0;
  const plot = bed.plots[plotIndex];
  if (!plot || !plot.crop || !plot.ripe) return 0;
  const crop = cropById(plot.crop);
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + 1;
  plot.crop = null;
  plot.growth = 0;
  plot.ripe = false;
  state.message = `Harvested a ${crop.name}! Sell it from your harvest basket.`;
  return crop.value;
}

// Sell everything in the harvest inventory for coins.
export function sellHarvest(state) {
  const { season } = seasonForDay(state.day);
  let total = 0;
  let count = 0;
  for (const [id, qty] of Object.entries(state.harvest)) {
    if (!qty) continue;
    total += sellPrice(cropById(id), season.id) * qty;
    count += qty;
  }
  if (count === 0) {
    state.message = 'Your harvest basket is empty — grow something first!';
    return 0;
  }
  state.harvest = {};
  state.coins += total;
  state.earned += total;
  state.message = `Sold ${count} crops for ${total} coins!${season.id ? ` ${season.name} prices are in season.` : ''}`;
  return total;
}

// One day passes: sprinklers water, moist crops grow, soil dries, the
// season calendar advances. Growth is faster in a crop's home season.
export function endDay(state) {
  if (state.over) return;
  const { season } = seasonForDay(state.day);
  for (const bed of state.beds) {
    if (bed.locked) continue;
    for (const plot of bed.plots) {
      if (state.upgrades.sprinkler) plot.moisture = Math.min(100, plot.moisture + SPRINKLER_AMOUNT);
      if (plot.crop && !plot.ripe) {
        if (plot.moisture >= MOISTURE_GROWTH_FLOOR) {
          let gain = 2;
          if (cropById(plot.crop).season === season.id) gain += 1;
          else gain -= 1;
          if (state.upgrades.compost) gain += 1;
          plot.growth = Math.min(99, plot.growth + Math.max(1, gain));
          if (plot.growth >= growthNeeded(cropById(plot.crop))) {
            plot.growth = 99;
            plot.ripe = true;
          }
        }
      }
      plot.moisture = Math.max(0, plot.moisture - DAILY_DRYING);
    }
  }
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.coins + state.earned >= GOAL_COINS || state.coins >= GOAL_COINS;
    state.message = state.won
      ? `Harvest Festival! You reached ${GOAL_COINS} coins — Sunpatch Hollow is yours!`
      : `The year is over. You earned ${state.earned} coins — short of ${GOAL_COINS}. Try again!`;
    return;
  }
  const next = seasonForDay(state.day);
  state.message = next.season.id !== season.id
    ? `A new season begins: ${next.season.name}! ${next.season.tip}`
    : `Day ${state.day} — ${next.season.name}. Water the beds that look dry.`;
}
