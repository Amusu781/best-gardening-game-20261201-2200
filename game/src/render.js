// render.js — draws every frame of Sunpatch Hollow on one canvas.
// Layout is a single screen: top bar, season calendar, garden beds,
// seed + harvest inventory, tools and shop. Nothing scrolls, so the whole
// game reads in one screenshot.

import { CROPS, cropById, sellPrice } from './crops.js';
import { SEASONS, seasonForDay, daysLeftInSeason } from './seasons.js';
import { GOAL_COINS, harvestCount, seedsOwned } from './state.js';
import { UPGRADES } from './shop.js';

export const W = 1280;
export const H = 800;

// Rectangles every interactive element lives in, shared with input.js.
export function layoutRects(state) {
  const rects = { plots: [], tools: {}, seeds: {}, buttons: {}, shopCards: [], seedShop: [] };
  const bedY = 158;
  for (let b = 0; b < state.beds.length; b++) {
    for (let p = 0; p < 6; p++) {
      rects.plots.push({ bed: b, plot: p, x: 16 + p * 136, y: bedY + b * 106, w: 128, h: 84 });
    }
  }
  const toolY = 148;
  rects.tools.seed = { x: 856, y: toolY, w: 128, h: 56 };
  rects.tools.can = { x: 992, y: toolY, w: 128, h: 56 };
  rects.tools.harvest = { x: 1128, y: toolY, w: 128, h: 56 };
  for (let i = 0; i < CROPS.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    rects.seeds[CROPS[i].id] = { x: 856 + col * 140, y: 252 + row * 62, w: 132, h: 56 };
  }
  rects.buttons.endDay = { x: 560, y: 716, w: 150, h: 52 };
  rects.buttons.sell = { x: 856, y: 596, w: 400, h: 40 };
  rects.buttons.shop = { x: 856, y: 656, w: 400, h: 44 };
  rects.buttons.sound = { x: 1216, y: 8, w: 48, h: 36 };
  rects.buttons.closeShop = { x: 760, y: 140, w: 90, h: 36 };
  for (let i = 0; i < UPGRADES.length; i++) {
    rects.shopCards.push({ id: UPGRADES[i].id, x: 90, y: 190 + i * 88, w: 700, h: 78 });
  }
  for (let i = 0; i < CROPS.length; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    rects.seedShop.push({ id: CROPS[i].id, x: 90 + col * 178, y: 564 + row * 52, w: 168, h: 46 });
  }
  return rects;
}

export function hitTest(state, x, y) {
  const r = layoutRects(state);
  if (state.shopOpen) {
    if (inside(x, y, r.buttons.closeShop)) return { kind: 'button', id: 'closeShop' };
    for (const c of r.shopCards) if (inside(x, y, c)) return { kind: 'shopCard', id: c.id };
    for (const c of r.seedShop) if (inside(x, y, c)) return { kind: 'seedShop', id: c.id };
    return { kind: 'none' };
  }
  for (const p of r.plots) if (inside(x, y, p)) return { kind: 'plot', bed: p.bed, plot: p.plot };
  for (const [tool, rect] of Object.entries(r.tools)) if (inside(x, y, rect)) return { kind: 'tool', id: tool };
  for (const [id, rect] of Object.entries(r.seeds)) if (inside(x, y, rect)) return { kind: 'seed', id };
  for (const [id, rect] of Object.entries(r.buttons)) if (inside(x, y, rect)) return { kind: 'button', id };
  return { kind: 'none' };
}

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerpColor(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// --- plant drawing: one recognisable shape per crop, per growth stage ----
function drawCrop(ctx, crop, stage, cx, baseY, s) {
  const leaf = crop.leaf;
  ctx.lineWidth = Math.max(2, s * 0.06);
  if (stage === 0) {
    // Sprout: two small leaves.
    ctx.strokeStyle = leaf;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - s * 0.35, baseY - s * 0.5, cx - s * 0.45, baseY - s * 0.7);
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + s * 0.35, baseY - s * 0.5, cx + s * 0.45, baseY - s * 0.7);
    ctx.stroke();
    return;
  }
  if (stage === 1) {
    // Leafy young plant.
    ctx.fillStyle = leaf;
    for (const dx of [-0.35, 0, 0.35]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, baseY - s * 0.45, s * 0.22, s * 0.38, dx * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Mature plant: stem + leaves, then the crop itself.
  ctx.strokeStyle = leaf;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - s * 0.9);
  ctx.stroke();
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.3, baseY - s * 0.55, s * 0.26, s * 0.16, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + s * 0.3, baseY - s * 0.45, s * 0.26, s * 0.16, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.color;
  const y = baseY - s * 0.95;
  if (crop.id === 'sunflower') {
    ctx.fillStyle = '#f7c531';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * s * 0.32, y + Math.sin(a) * s * 0.32, s * 0.18, s * 0.12, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(cx, y, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'corn') {
    ctx.fillStyle = '#f2d13d';
    ctx.beginPath();
    ctx.ellipse(cx, y, s * 0.22, s * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.beginPath();
    ctx.moveTo(cx, y - s * 0.4);
    ctx.lineTo(cx, y + s * 0.4);
    ctx.stroke();
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(cx, y + s * 0.1, s * 0.5, s * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c1e';
    ctx.beginPath();
    ctx.moveTo(cx, y - s * 0.2);
    ctx.lineTo(cx, y + s * 0.42);
    ctx.stroke();
  } else if (crop.id === 'moonberry') {
    for (const [dx, dy] of [[-0.3, 0], [0.3, -0.1], [0, 0.25], [-0.15, -0.3]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, y + dy * s, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'cabbage' || crop.id === 'lettuce') {
    ctx.beginPath();
    ctx.arc(cx, y + s * 0.12, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(cx - s * 0.12, y, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'carrot' || crop.id === 'radish' || crop.id === 'turnip') {
    ctx.beginPath();
    ctx.ellipse(cx, y + s * 0.22, s * 0.3, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tomato, peas, squash: clusters of round fruit.
    for (const [dx, dy] of [[-0.28, 0.05], [0.28, 0.05], [0, -0.22]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, y + dy * s, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// --- the watering can, drawn in hand --------------------------------------
export function drawWateringCan(ctx, x, y, s, tilt = -0.15) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#3f7fb8';
  ctx.strokeStyle = '#2b5a86';
  ctx.lineWidth = 2;
  roundRect(ctx, -s * 0.5, -s * 0.45, s * 0.9, s * 0.7, s * 0.12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s * 0.4, -s * 0.2);
  ctx.lineTo(s * 0.95, -s * 0.55);
  ctx.lineTo(s * 0.95, -s * 0.35);
  ctx.lineTo(s * 0.4, s * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fc4e8';
  ctx.beginPath();
  ctx.arc(s * 0.95, -s * 0.45, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b5a86';
  ctx.beginPath();
  ctx.arc(-s * 0.05, -s * 0.45, s * 0.32, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#8fd0f5';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(s * (1.05 + i * 0.08), -s * (0.28 - i * 0.1), s * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- the whole frame -------------------------------------------------------
export function render(ctx, state) {
  const { season } = seasonForDay(state.day);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(1, '#fdf6e3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  drawTopBar(ctx, state, season);
  drawCalendar(ctx, state, season);
  drawGarden(ctx, state, season);
  drawSidePanel(ctx, state, season);
  drawBottomBar(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.over) drawEndScreen(ctx, state);
  drawCursorCan(ctx, state);
}

function drawTopBar(ctx, state, season) {
  ctx.fillStyle = 'rgba(46,74,32,0.92)';
  ctx.fillRect(0, 0, W, 52);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Sunpatch Hollow', 16, 36);
  ctx.font = 'bold 20px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${state.coins} coins`, 560, 35);
  ctx.fillText(`Day ${state.day} / 28`, 760, 35);
  ctx.fillStyle = season.accent;
  roundRect(ctx, 790, 10, 200, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(`${season.name} · ${daysLeftInSeason(state.day)}d left`, 890, 34);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'right';
  ctx.font = '16px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(`Goal ${GOAL_COINS} 🪙`, 1200, 33);
  // Goal progress bar.
  const prog = Math.min(1, state.coins / GOAL_COINS);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  roundRect(ctx, 1010, 40, 190, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 1010, 40, 190 * prog, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(state.muted ? '🔇' : '🔊', 1240, 33);
}

function drawCalendar(ctx, state, season) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 12, 58, W - 24, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#2e4a20';
  ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEASON CALENDAR', 22, 76);
  // Season names sit above their 7 cells; cells sit below, so nothing overlaps.
  ctx.font = 'bold 12px Trebuchet MS, Verdana, sans-serif';
  const cellW = 35;
  const gap = 3;
  const startX = 170;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = SEASONS[i].accent;
    ctx.fillText(SEASONS[i].name, startX + i * 7 * (cellW + gap) + 2, 74);
  }
  for (let d = 1; d <= 28; d++) {
    const s = SEASONS[Math.floor((d - 1) / 7)];
    const x = startX + (d - 1) * (cellW + gap);
    const y = 80;
    ctx.fillStyle = s.accent;
    ctx.globalAlpha = d === state.day ? 1 : 0.45;
    roundRect(ctx, x, y, cellW, 26, 6);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === state.day) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      roundRect(ctx, x - 1, y - 1, cellW + 2, 28, 7);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cellW / 2, y + 19);
  }
}

function drawGarden(ctx, state, season) {
  const r = layoutRects(state);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, 8, 112, 832, 556, 12);
  ctx.fill();
  ctx.fillStyle = '#2e4a20';
  ctx.font = 'bold 16px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 YOUR GARDEN — click a plot with your tool', 20, 132);
  for (let b = 0; b < state.beds.length; b++) {
    const bed = state.beds[b];
    const y = 140 + b * 106;
    ctx.fillStyle = '#5b4632';
    ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'left'; // the plot loop below leaves textAlign as 'center'
    ctx.fillText(bed.locked ? `Bed ${b + 1} — LOCKED (buy Extra Bed)` : `Bed ${b + 1}`, 20, y + 12);
    for (let p = 0; p < 6; p++) {
      const plot = bed.plots[p];
      const pr = r.plots[b * 6 + p];
      const px = pr.x;
      const py = y + 18;
      if (bed.locked) {
        ctx.fillStyle = '#c9bda6';
        roundRect(ctx, px, py, 128, 84, 8);
        ctx.fill();
        ctx.fillStyle = '#8a7a5f';
        ctx.font = 'bold 22px Trebuchet MS, Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🔒', px + 64, py + 52);
        continue;
      }
      const wet = plot.moisture / 100;
      ctx.fillStyle = lerpColor('#b08254', '#5f3d22', wet);
      roundRect(ctx, px, py, 128, 84, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 2;
      roundRect(ctx, px, py, 128, 84, 8);
      ctx.stroke();
      // Moisture bar.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(px + 6, py + 72, 116, 6);
      ctx.fillStyle = '#4db2e8';
      ctx.fillRect(px + 6, py + 72, 116 * wet, 6);
      if (plot.crop) {
        const crop = cropById(plot.crop);
        const frac = plot.growth / 99;
        const stage = plot.ripe ? 3 : frac < 0.3 ? 0 : frac < 0.65 ? 1 : 2;
        drawCrop(ctx, crop, stage, px + 64, py + 68, 34);
        if (plot.ripe) {
          ctx.fillStyle = 'rgba(255,217,77,0.9)';
          ctx.beginPath();
          ctx.arc(px + 112, py + 14, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#7a4d00';
          ctx.font = 'bold 16px Trebuchet MS, Verdana, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('!', px + 112, py + 20);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = 'bold 11px Trebuchet MS, Verdana, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(plot.ripe ? 'RIPE!' : crop.name, px + 6, py + 14);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.font = '13px Trebuchet MS, Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty soil', px + 64, py + 46);
      }
      if (season.id === 'winter' && !bed.locked) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(px, py, 128, 8);
      }
    }
  }
}

function drawSidePanel(ctx, state, season) {
  const r = layoutRects(state);
  // Tools.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 848, 112, 416, 100, 10);
  ctx.fill();
  ctx.fillStyle = '#2e4a20';
  ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛠 TOOLS — 1 seed · 2 can · 3 harvest', 858, 132);
  const tools = [
    ['seed', '🌱 Seed', state.selectedSeed ? cropById(state.selectedSeed).name : ''],
    ['can', '💧 Watering Can', state.upgrades.goldenCan ? 'Golden' : ''],
    ['harvest', '✋ Harvest', ''],
  ];
  for (const [id, label, sub] of tools) {
    const t = r.tools[id];
    const active = state.tool === id;
    ctx.fillStyle = active ? '#2e7d32' : '#e8e0cc';
    roundRect(ctx, t.x, t.y, t.w, t.h, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      roundRect(ctx, t.x, t.y, t.w, t.h, 8);
      ctx.stroke();
    }
    ctx.fillStyle = active ? '#fff' : '#2e4a20';
    ctx.font = 'bold 14px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, t.x + t.w / 2, t.y + 24);
    ctx.font = 'bold 12px Trebuchet MS, Verdana, sans-serif';
    ctx.fillStyle = active ? '#ffd94d' : '#7a6a4f';
    ctx.fillText(active ? '★ IN HAND ★' : sub, t.x + t.w / 2, t.y + 44);
  }
  // Seed inventory.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 848, 220, 416, 268, 10);
  ctx.fill();
  ctx.fillStyle = '#2e4a20';
  ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🌰 SEED INVENTORY — ${seedsOwned(state)} seeds`, 858, 240);
  for (const crop of CROPS) {
    const c = r.seeds[crop.id];
    const owned = state.seeds[crop.id] || 0;
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#fff3c4' : '#f4efe2';
    roundRect(ctx, c.x, c.y, c.w, c.h, 7);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 2;
      roundRect(ctx, c.x, c.y, c.w, c.h, 7);
      ctx.stroke();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(c.x + 16, c.y + 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e4a20';
    ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, c.x + 30, c.y + 18);
    ctx.font = '12px Trebuchet MS, Verdana, sans-serif';
    ctx.fillStyle = owned > 0 ? '#2e4a20' : '#b05555';
    ctx.fillText(`×${owned}  ·  ${crop.days}d  ·  ${crop.season}`, c.x + 10, c.y + 40);
  }
  // Harvest basket.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 848, 496, 416, 152, 10);
  ctx.fill();
  ctx.fillStyle = '#2e4a20';
  ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🧺 HARVEST BASKET — ${harvestCount(state)} crops`, 858, 516);
  const items = Object.entries(state.harvest).filter(([, q]) => q > 0);
  if (items.length === 0) {
    ctx.fillStyle = '#7a6a4f';
    ctx.font = '13px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Nothing harvested yet — ripe crops glow!', 858, 542);
  } else {
    const shown = items.slice(0, 3);
    shown.forEach(([id, qty], i) => {
      const crop = cropById(id);
      const price = sellPrice(crop, season.id);
      const y = 542 + i * 18;
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(866, y - 4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2e4a20';
      ctx.font = '13px Trebuchet MS, Verdana, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${crop.name} ×${qty} = ${price * qty}🪙`, 880, y);
    });
    if (items.length > 3) {
      ctx.fillStyle = '#7a6a4f';
      ctx.font = '13px Trebuchet MS, Verdana, sans-serif';
      ctx.fillText(`+ ${items.length - 3} more crops…`, 858, 542 + 3 * 18);
    }
  }
  const sell = r.buttons.sell;
  ctx.fillStyle = harvestCount(state) > 0 ? '#b8860b' : '#b8b09a';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('💰 SELL HARVEST', sell.x + sell.w / 2, sell.y + 29);
  const shop = r.buttons.shop;
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, shop.x, shop.y, shop.w, shop.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('🛒 SHOP — seeds & upgrades', shop.x + shop.w / 2, shop.y + 29);
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(46,74,32,0.92)';
  roundRect(ctx, 8, 676, 832, 116, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '15px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  wrapText(ctx, state.message, 24, 700, 520, 22);
  ctx.font = '13px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('Click a plot to use your tool · Space = End Day · S = Shop · M = Sound', 24, 772);
  const end = layoutRects(state).buttons.endDay;
  ctx.fillStyle = '#e8960f';
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 END DAY', end.x + end.w / 2, end.y + 33);
  ctx.fillStyle = '#fff';
  ctx.font = '12px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('crops grow overnight', end.x + end.w / 2, end.y + 48);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lh;
    } else line = test;
  }
  ctx.fillText(line, x, cy);
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, 60, 116, 800, 624, 14);
  ctx.fill();
  ctx.strokeStyle = '#2e4a20';
  ctx.lineWidth = 3;
  roundRect(ctx, 60, 116, 800, 624, 14);
  ctx.stroke();
  ctx.fillStyle = '#2e4a20';
  ctx.font = 'bold 24px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛒 Garden Shop', 90, 162);
  ctx.font = 'bold 16px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(`Your coins: ${state.coins} 🪙`, 560, 162);
  const close = layoutRects(state).buttons.closeShop;
  ctx.fillStyle = '#b05555';
  roundRect(ctx, close.x, close.y, close.w, close.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✕ CLOSE', close.x + close.w / 2, close.y + 24);
  const r = layoutRects(state);
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#2e4a20';
  ctx.fillText('UPGRADES', 90, 186);
  for (let i = 0; i < UPGRADES.length; i++) {
    const u = UPGRADES[i];
    const c = r.shopCards[i];
    const owned = state.upgrades[u.id];
    ctx.fillStyle = owned ? '#d8ecd0' : '#fff';
    roundRect(ctx, c.x, c.y, c.w, c.h, 10);
    ctx.fill();
    ctx.strokeStyle = owned ? '#2e7d32' : '#c9bda6';
    ctx.lineWidth = 2;
    roundRect(ctx, c.x, c.y, c.w, c.h, 10);
    ctx.stroke();
    ctx.fillStyle = '#2e4a20';
    ctx.font = 'bold 18px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText(u.name, c.x + 16, c.y + 30);
    ctx.font = '14px Trebuchet MS, Verdana, sans-serif';
    ctx.fillStyle = '#5b4632';
    ctx.fillText(u.blurb, c.x + 16, c.y + 56);
    ctx.textAlign = 'right';
    ctx.font = 'bold 18px Trebuchet MS, Verdana, sans-serif';
    ctx.fillStyle = owned ? '#2e7d32' : '#b8860b';
    ctx.fillText(owned ? '✓ OWNED' : `${u.price} 🪙`, c.x + c.w - 16, c.y + 34);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#2e4a20';
  ctx.font = 'bold 17px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('BUY SEEDS — click a crop', 90, 556);
  for (const c of r.seedShop) {
    const crop = cropById(c.id);
    const owned = state.seeds[crop.id] || 0;
    ctx.fillStyle = '#fff';
    roundRect(ctx, c.x, c.y, c.w, c.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#c9bda6';
    ctx.lineWidth = 1;
    roundRect(ctx, c.x, c.y, c.w, c.h, 8);
    ctx.stroke();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(c.x + 14, c.y + 24, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e4a20';
    ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText(`${crop.name} ×${owned}`, c.x + 28, c.y + 20);
    ctx.fillStyle = '#b8860b';
    ctx.font = '13px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText(`+1 seed · ${crop.seed}🪙`, c.x + 28, c.y + 38);
  }
}

function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(20,30,15,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, 340, 240, 600, 320, 16);
  ctx.fill();
  ctx.strokeStyle = '#2e4a20';
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 240, 600, 320, 16);
  ctx.stroke();
  ctx.fillStyle = '#2e4a20';
  ctx.font = 'bold 30px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.won ? '🎉 HARVEST FESTIVAL!' : '🌾 The Year Ends', 640, 300);
  ctx.font = '18px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(state.won
    ? `You reached ${GOAL_COINS} coins — Sunpatch Hollow is yours!`
    : `You earned ${state.earned} coins — short of ${GOAL_COINS}.`, 640, 340);
  ctx.fillText(`Final coins: ${state.coins}  ·  Harvested: ${Object.values(state.harvest).reduce((a, b) => a + b, 0)} crops`, 640, 380);
  ctx.font = 'bold 18px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('Press R to play a new year', 640, 440);
  ctx.font = '15px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#5b4632';
  ctx.fillText('Sunpatch Hollow — 4 seasons, 12 crops, 4 upgrades', 640, 500);
}

function drawCursorCan(ctx, state) {
  if (state.tool !== 'can' || !state.hover || state.shopOpen || state.over) return;
  const r = layoutRects(state);
  const plot = r.plots[state.hover.bed * 6 + state.hover.plot];
  if (!plot) return;
  drawWateringCan(ctx, plot.x + 96, plot.y + 18, 46);
}
