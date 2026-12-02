// Fern Hollow — deterministic screenshot scenes.
// When the page is opened with ?shot=1..4 the game arranges one fixed
// scene instead of a fresh garden. Every value below is a literal or
// derived from a seeded generator, so the same shot always renders
// the same frame for the judges' screenshots.

import { cropById } from './config.js';
import { setDay } from './calendar.js';

// Put a crop in a bed at an exact stage (0 seed, 1 sprout, 2 growing,
// 3 ripe) with a touch of progress inside that stage.
function stageBed(garden, index, cropId, stage, moisture) {
  const bed = garden.beds[index];
  const crop = cropById(cropId);
  bed.cropId = cropId;
  bed.progress = Math.min(crop.growDays, ((stage + 0.45) / 4) * crop.growDays);
  if (stage === 3) bed.progress = crop.growDays;
  bed.moisture = moisture;
}

function clearBed(garden, index, moisture) {
  const bed = garden.beds[index];
  bed.cropId = null;
  bed.progress = 0;
  bed.moisture = moisture;
}

function fillPurse(state, coins, seeds, harvest) {
  state.player.coins = coins;
  state.player.seeds = { ...seeds };
  state.player.harvest = { ...harvest };
}

export function applyShot(state, shot) {
  const g = state.garden;
  state.shot = shot;

  if (shot === 1) {
    // Cover: a misty Spring morning, beds at mixed stages, the
    // gardener already holding the watering can.
    setDay(state.calendar, 3);
    stageBed(g, 0, 'fern', 2, 62);
    stageBed(g, 1, 'fern', 3, 78);
    stageBed(g, 2, 'garlic', 1, 88);
    clearBed(g, 3, 55);
    stageBed(g, 4, 'hazelnut', 0, 48);
    stageBed(g, 5, 'chanterelle', 1, 70);
    stageBed(g, 6, 'fern', 1, 92);
    stageBed(g, 7, 'garlic', 2, 84);
    stageBed(g, 8, 'fern', 0, 66);
    clearBed(g, 9, 38);
    fillPurse(state, 24, { fern: 2, chanterelle: 2, garlic: 1, hazelnut: 1 }, { fern: 0, chanterelle: 0, garlic: 0, hazelnut: 0 });
    state.player.tool = 'can';
    state.player.x = 452;
    state.message = 'Spring mist over the hollow. The shaded beds are still damp.';
  } else if (shot === 2) {
    // Summer at full leaf: big ferns and chanterelles, a stocked
    // seed shelf and the first pickings in the harvest basket.
    setDay(state.calendar, 10);
    stageBed(g, 0, 'fern', 3, 58);
    stageBed(g, 1, 'chanterelle', 2, 82);
    stageBed(g, 2, 'chanterelle', 3, 90);
    stageBed(g, 3, 'hazelnut', 2, 44);
    stageBed(g, 4, 'fern', 3, 36);
    stageBed(g, 5, 'fern', 2, 64);
    stageBed(g, 6, 'garlic', 3, 86);
    stageBed(g, 7, 'hazelnut', 1, 74);
    stageBed(g, 8, 'chanterelle', 2, 80);
    stageBed(g, 9, 'garlic', 1, 30);
    fillPurse(state, 57, { fern: 3, chanterelle: 2, garlic: 2, hazelnut: 2 }, { fern: 2, chanterelle: 1, garlic: 0, hazelnut: 0 });
    state.player.tool = 'can';
    state.player.x = 380;
    state.message = 'Summer: the hollow is lush and the bright beds thirst fast.';
  } else if (shot === 3) {
    // Autumn harvest: ripe crops everywhere and a full basket.
    setDay(state.calendar, 18);
    stageBed(g, 0, 'chanterelle', 3, 72);
    stageBed(g, 1, 'chanterelle', 3, 88);
    stageBed(g, 2, 'hazelnut', 3, 92);
    stageBed(g, 3, 'fern', 3, 60);
    stageBed(g, 4, 'hazelnut', 2, 40);
    stageBed(g, 5, 'fern', 3, 78);
    stageBed(g, 6, 'chanterelle', 2, 90);
    stageBed(g, 7, 'garlic', 3, 84);
    stageBed(g, 8, 'hazelnut', 3, 68);
    stageBed(g, 9, 'chanterelle', 3, 34);
    fillPurse(state, 83, { fern: 1, chanterelle: 1, garlic: 2, hazelnut: 0 }, { fern: 3, chanterelle: 4, garlic: 2, hazelnut: 3 });
    state.player.tool = 'harvest';
    state.player.x = 520;
    state.message = 'Autumn harvest day — chanterelles earn a season bonus now.';
  } else if (shot === 4) {
    // Winter quiet: bare branches, a few hardy garlic beds still
    // growing, and the calendar carrying the scene.
    setDay(state.calendar, 25);
    clearBed(g, 0, 52);
    stageBed(g, 1, 'garlic', 2, 80);
    clearBed(g, 2, 66);
    stageBed(g, 3, 'garlic', 1, 74);
    clearBed(g, 4, 44);
    clearBed(g, 5, 58);
    stageBed(g, 6, 'garlic', 3, 88);
    clearBed(g, 7, 70);
    stageBed(g, 8, 'garlic', 0, 62);
    clearBed(g, 9, 40);
    fillPurse(state, 121, { fern: 2, chanterelle: 1, garlic: 3, hazelnut: 1 }, { fern: 0, chanterelle: 0, garlic: 1, hazelnut: 0 });
    state.player.tool = 'info';
    state.player.x = 430;
    state.message = 'Winter in the hollow. Wild garlic still grows in the shade.';
  }
}

// Read ?shot= from the page URL; anything else means a normal game.
export function shotFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('shot');
  const n = Number(raw);
  return [1, 2, 3, 4].includes(n) ? n : 0;
}
