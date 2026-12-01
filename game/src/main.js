// main.js — bootstrap for Sunpatch Hollow.
// Starts a fresh game (or a staged screenshot state from ?shot=), then
// redraws the canvas every animation frame.

import { newGame, stagedState } from './state.js';
import { render, W, H } from './render.js';
import { canvasPoint, handleClick, handleHover, handleKey } from './input.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let state = shot ? stagedState(shot) : newGame();
// In staged shots the can hovers over a mid-garden plot so it is in hand.
if (shot === 'cover') state.hover = { bed: 1, plot: 1 };
if (shot === 'shop') state.hover = { bed: 0, plot: 0 };

canvas.addEventListener('click', (event) => {
  const p = canvasPoint(canvas, event);
  const next = handleClick(state, p.x, p.y);
  if (next) state = next;
});
canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(canvas, event);
  handleHover(state, p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  const next = handleKey(state, event.key);
  if (next) state = next;
});

function frame() {
  render(ctx, state);
  requestAnimationFrame(frame);
}
frame();
