// input.js — mouse and keyboard for Sunpatch Hollow.
// Clicks are hit-tested against the same rectangles render.js draws,
// so what you see is exactly what you can click.

import { hitTest } from './render.js';
import { plantSeed, waterPlot, harvestPlot, sellHarvest, endDay } from './garden.js';
import { buySeed, buyUpgrade } from './shop.js';
import { playSound, unlockAudio } from './audio.js';
import { newGame } from './state.js';

// Convert a pointer event to canvas coordinates (canvas is scaled by CSS).
export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

// One click. Returns the new state when the game restarts, else null.
export function handleClick(state, x, y) {
  unlockAudio();
  const hit = hitTest(state, x, y);
  if (hit.kind === 'none') return null;
  if (hit.kind === 'plot') {
    if (state.over) return null;
    if (state.tool === 'seed') {
      if (plantSeed(state, hit.bed, hit.plot)) playSound('plant', state.muted);
      else playSound('error', state.muted);
    } else if (state.tool === 'can') {
      if (waterPlot(state, hit.bed, hit.plot)) playSound('water', state.muted);
    } else if (state.tool === 'harvest') {
      if (harvestPlot(state, hit.bed, hit.plot)) playSound('harvest', state.muted);
      else playSound('error', state.muted);
    }
    return null;
  }
  if (hit.kind === 'tool') {
    state.tool = hit.id;
    state.message = hit.id === 'seed'
      ? 'Seed tool in hand — pick a seed, then click an empty plot.'
      : hit.id === 'can'
        ? 'Watering can in hand — click a plot to water it.'
        : 'Harvest hand ready — click a glowing ripe crop to gather it.';
    return null;
  }
  if (hit.kind === 'seed') {
    state.selectedSeed = hit.id;
    state.tool = 'seed';
    state.message = `Selected ${hit.id} seeds. Click an empty plot to plant.`;
    return null;
  }
  if (hit.kind === 'button') {
    if (hit.id === 'endDay') {
      endDay(state);
      playSound('day', state.muted);
    } else if (hit.id === 'sell') {
      if (sellHarvest(state) > 0) playSound('coin', state.muted);
      else playSound('error', state.muted);
    } else if (hit.id === 'shop') {
      state.shopOpen = true;
    } else if (hit.id === 'closeShop') {
      state.shopOpen = false;
    } else if (hit.id === 'sound') {
      state.muted = !state.muted;
      state.message = state.muted ? 'Sound off.' : 'Sound on.';
    }
    return null;
  }
  if (hit.kind === 'shopCard') {
    if (buyUpgrade(state, hit.id)) playSound('coin', state.muted);
    else playSound('error', state.muted);
    return null;
  }
  if (hit.kind === 'seedShop') {
    if (buySeed(state, hit.id)) playSound('coin', state.muted);
    else playSound('error', state.muted);
    return null;
  }
  return null;
}

// Hover position, used to draw the watering can in hand over the garden.
export function handleHover(state, x, y) {
  const hit = hitTest(state, x, y);
  state.hover = hit.kind === 'plot' ? { bed: hit.bed, plot: hit.plot } : null;
}

// Keys: 1/2/3 tools, Space/Enter end day, S shop, M sound, R restart.
export function handleKey(state, key) {
  if (key === '1') { state.tool = 'seed'; return null; }
  if (key === '2') { state.tool = 'can'; return null; }
  if (key === '3') { state.tool = 'harvest'; return null; }
  if (key === ' ' || key === 'Enter') {
    if (!state.over && !state.shopOpen) { endDay(state); playSound('day', state.muted); }
    return null;
  }
  if (key === 's' || key === 'S') { state.shopOpen = !state.shopOpen; return null; }
  if (key === 'm' || key === 'M') { state.muted = !state.muted; return null; }
  if ((key === 'r' || key === 'R') && state.over) return newGame();
  return null;
}
