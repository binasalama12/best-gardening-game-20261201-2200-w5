// Fern Hollow — garden state: the ten beds, their shade and moisture,
// and what a night of growth does to them.
//
// The old stump sits in the middle of the hollow. Beds near it sit in
// shade: their soil holds moisture longer, but crops there grow a
// little slower. Edge beds get the sun: they dry out fast yet grow
// quickly while they are wet. Both numbers are fixed per bed and the
// moisture itself carries over from day to day.

import { BED_COUNT, BED_COLS, cropById } from './config.js';

// Shade per bed, 0 (full sun) .. 1 (deep shade). The stump stands
// between the two middle columns, so columns 1..3 are the shadiest,
// the upper row slightly more than the lower one.
const SHADE_BY_COL = [0.15, 0.55, 0.95, 0.55, 0.15];

export function shadeOf(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  const base = SHADE_BY_COL[col];
  return row === 0 ? Math.min(1, base + 0.08) : base;
}

export function createBed(index) {
  return {
    index,
    shade: shadeOf(index),
    moisture: 40, // 0..100, persists across days
    cropId: null,
    progress: 0, // growth points; stage derives from crop.growDays
    wateredToday: false,
  };
}

export function createGarden() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) beds.push(createBed(i));
  return { beds };
}

// Growth stage 0..3 for the crop in a bed, or -1 when the bed is empty.
export function stageOf(bed) {
  if (!bed.cropId) return -1;
  const crop = cropById(bed.cropId);
  if (!crop) return -1;
  const stage = Math.floor((bed.progress / crop.growDays) * 4);
  return Math.min(3, stage);
}

export function isRipe(bed) {
  return stageOf(bed) === 3;
}

// One night passes over the garden. Wet soil feeds growth; shade slows
// growth a touch but also slows drying, so shaded beds stay workable
// for more days between waterings.
export function growOvernight(garden) {
  for (const bed of garden.beds) {
    const dryLoss = 26 - bed.shade * 16; // sunny beds lose ~26, shady ~10
    if (bed.cropId && bed.moisture >= 20) {
      const crop = cropById(bed.cropId);
      if (crop && bed.progress < crop.growDays) {
        const shadeDrag = 1 - bed.shade * 0.3; // deep shade: 30% slower
        const drink = bed.moisture >= 55 ? 1 : 0.7;
        bed.progress = Math.min(crop.growDays, bed.progress + shadeDrag * drink);
      }
    }
    bed.moisture = Math.max(0, Math.round(bed.moisture - dryLoss));
    bed.wateredToday = false;
  }
}

// Rain and dew settle unevenly; shaded soil keeps a small overnight gift.
export function morningDew(garden, amount) {
  for (const bed of garden.beds) {
    bed.moisture = Math.min(100, bed.moisture + Math.round(amount * (0.5 + bed.shade)));
  }
}
