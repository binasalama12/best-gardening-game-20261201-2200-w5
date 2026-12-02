// Fern Hollow — the four hand tools and the actions they perform on a
// bed: plant a seed, water with the can, harvest a ripe crop, or look
// closely with the info tool. Also the market actions: buying seeds
// and selling the harvest for coins.

import { CROPS, cropById, SEASON_BONUS } from './config.js';
import { isRipe, stageOf } from './garden.js';
import { seasonName } from './calendar.js';

export const TOOLS = [
  { id: 'seed', key: '1', name: 'Seed' },
  { id: 'can', key: '2', name: 'Watering Can' },
  { id: 'harvest', key: '3', name: 'Harvest' },
  { id: 'info', key: '4', name: 'Info' },
];

export function createPlayer() {
  return {
    coins: 0,
    tool: 'seed',
    cropIndex: 0, // which seed is in hand when the seed tool is active
    seeds: {}, // cropId -> count owned
    harvest: {}, // cropId -> count picked and unsold
    x: 430,
    y: 690,
    face: 1,
    lastWaterAt: 0, // timestamp of the last watering, for the splash
  };
}

export function selectedCrop(player) {
  return CROPS[player.cropIndex];
}

// Apply the active tool to a bed. Returns a short message for the log.
export function useTool(state, bed) {
  const player = state.player;
  if (player.tool === 'seed') return plantSeed(state, bed);
  if (player.tool === 'can') return waterBed(state, bed);
  if (player.tool === 'harvest') return harvestBed(state, bed);
  return inspectBed(state, bed);
}

export function plantSeed(state, bed) {
  const crop = selectedCrop(state.player);
  if (bed.cropId) return 'That bed is already planted.';
  if ((state.player.seeds[crop.id] || 0) <= 0) {
    return `No ${crop.name} seed left — buy more in the seed panel.`;
  }
  state.player.seeds[crop.id] -= 1;
  bed.cropId = crop.id;
  bed.progress = 0;
  state.sfx('plant');
  return `Planted ${crop.name}.`;
}

export function waterBed(state, bed) {
  bed.moisture = 100;
  bed.wateredToday = true;
  state.player.lastWaterAt = state.now;
  state.sfx('water');
  return bed.cropId ? 'Watered. The soil drinks deep.' : 'Watered the empty soil.';
}

export function harvestBed(state, bed) {
  if (!bed.cropId) return 'Nothing grows in that bed.';
  if (!isRipe(bed)) return 'Not ripe yet — give it more days.';
  const crop = cropById(bed.cropId);
  state.player.harvest[crop.id] = (state.player.harvest[crop.id] || 0) + 1;
  bed.cropId = null;
  bed.progress = 0;
  state.sfx('pick');
  return `Harvested ${crop.name}.`;
}

export function inspectBed(state, bed) {
  const shadeWord = bed.shade >= 0.7 ? 'deep shade' : bed.shade >= 0.4 ? 'half shade' : 'bright edge';
  if (!bed.cropId) return `Bed ${bed.index + 1}: empty, ${shadeWord}, moisture ${bed.moisture}%.`;
  const crop = cropById(bed.cropId);
  const stageNames = ['seed', 'sprout', 'growing', 'ripe'];
  return `Bed ${bed.index + 1}: ${crop.name}, ${stageNames[stageOf(bed)]}, ${shadeWord}, moisture ${bed.moisture}%.`;
}

// Buy one seed of a crop if the purse allows it.
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.player.coins < crop.seedCost) return `Need ${crop.seedCost} coins for ${crop.name} seed.`;
  state.player.coins -= crop.seedCost;
  state.player.seeds[cropId] = (state.player.seeds[cropId] || 0) + 1;
  state.sfx('coin');
  return `Bought ${crop.name} seed for ${crop.seedCost} coins.`;
}

// Sell the whole harvest pile. A crop sold in its favourite season
// earns the season bonus on top of its normal price.
export function sellHarvest(state) {
  const season = seasonName(state.calendar);
  let total = 0;
  let items = 0;
  for (const crop of CROPS) {
    const n = state.player.harvest[crop.id] || 0;
    if (n === 0) continue;
    const unit = crop.bestSeason === season ? Math.round(crop.sellPrice * SEASON_BONUS) : crop.sellPrice;
    total += unit * n;
    items += n;
    state.player.harvest[crop.id] = 0;
  }
  if (items === 0) return 'Nothing to sell yet.';
  state.player.coins += total;
  state.sfx('coin');
  return `Sold ${items} item(s) for ${total} coins.`;
}
