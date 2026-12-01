// shop.js — seed buying and the four upgrades.
// Upgrades change how the garden plays: sprinkler, compost, an extra bed
// and a golden watering can, each bought once with coins.

import { cropById } from './crops.js';

export const UPGRADES = [
  { id: 'sprinkler', name: 'Sprinkler', price: 120, blurb: 'Waters every bed each morning (+40 moisture).' },
  { id: 'compost', name: 'Compost Bin', price: 80, blurb: 'Watered crops grow +1 faster every day.' },
  { id: 'extraBed', name: 'Extra Bed', price: 150, blurb: 'Unlocks a fifth bed — 6 more plots to plant.' },
  { id: 'goldenCan', name: 'Golden Can', price: 100, blurb: 'Waters +80 moisture instead of +50.' },
];

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seed) {
    state.message = `Not enough coins for ${crop.name} seeds (${crop.seed} coins each).`;
    return false;
  }
  state.coins -= crop.seed;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.selectedSeed = cropId;
  state.message = `Bought a ${crop.name} seed. Click a bed to plant it!`;
  return true;
}

export function buyUpgrade(state, upgradeId) {
  const upgrade = UPGRADES.find((u) => u.id === upgradeId);
  if (!upgrade) return false;
  if (state.upgrades[upgradeId]) {
    state.message = `You already own the ${upgrade.name}.`;
    return false;
  }
  if (state.coins < upgrade.price) {
    state.message = `The ${upgrade.name} costs ${upgrade.price} coins — sell some harvest first!`;
    return false;
  }
  state.coins -= upgrade.price;
  state.upgrades[upgradeId] = true;
  if (upgradeId === 'extraBed') state.beds[state.beds.length - 1].locked = false;
  state.message = `${upgrade.name} bought! ${upgrade.blurb}`;
  return true;
}
