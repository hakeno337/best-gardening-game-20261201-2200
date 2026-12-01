// Mentari Acres — soil.js
// One job: the garden bed model — planting, watering, growth, wilting and harvest.
// Pure state transitions; the renderer only reads what these functions return.

import { cropById, isBlocked } from './crops.js';

export function newBed() {
  return {
    crop: null,      // crop id or null
    growth: 0,       // 0..1, 1 = mature
    stage: 0,        // 0 sprout, 1 seedling, 2 growing, 3 mature
    moisture: 0.4,   // 0..1, soil wetness
    dryDays: 0,      // consecutive mornings with dry soil
    wilted: false,   // drooping: one dry morning
    failed: false,   // dead: two dry mornings in a row
  };
}

export function newGarden() {
  return Array.from({ length: 8 }, () => newBed());
}

// Plant a seed if the bed is empty and the player owns one. Returns 'ok' or a reason.
export function plantBed(bed, cropId, seeds) {
  if (bed.crop) return 'occupied';
  const crop = cropById(cropId);
  if (!crop) return 'no-crop';
  if ((seeds[cropId] || 0) <= 0) return 'no-seeds';
  seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.growth = 0;
  bed.stage = 0;
  bed.moisture = 0.55;
  bed.dryDays = 0;
  bed.wilted = false;
  bed.failed = false;
  return 'ok';
}

// Water a bed: soil soaks to full. Returns false when there is nothing to water.
export function waterBed(bed) {
  if (!bed.crop) return false;
  bed.moisture = 1;
  bed.dryDays = 0;
  bed.wilted = false;
  return true;
}

// Harvest a mature crop into the harvest basket. Returns the crop id or null.
export function harvestBed(bed, harvest) {
  if (!bed.crop || bed.stage < 3) return null;
  const id = bed.crop;
  harvest[id] = (harvest[id] || 0) + 1;
  bed.crop = null;
  bed.growth = 0;
  bed.stage = 0;
  bed.moisture = 0.4;
  bed.dryDays = 0;
  bed.wilted = false;
  bed.failed = false;
  return id;
}

export function bedIsMature(bed) { return !!bed.crop && bed.stage >= 3; }
export function bedIsEmpty(bed) { return !bed.crop; }

// One morning passes for a single bed. Returns an event object for the Day Report,
// or null when nothing worth reporting happened.
export function advanceDayBed(bed, season, hasFertilizer) {
  if (!bed.crop) return null;
  const crop = cropById(bed.crop);
  const blocked = isBlocked(bed.crop, season);

  if (bed.moisture <= 0.05) {
    bed.dryDays += 1;
    bed.wilted = true;
    if (bed.dryDays >= 2) {
      const id = bed.crop;
      bed.crop = null; bed.growth = 0; bed.stage = 0;
      bed.moisture = 0.4; bed.dryDays = 0; bed.wilted = false; bed.failed = true;
      return { kind: 'failed', crop: id, reason: 'no water for 2 mornings' };
    }
    return { kind: 'wilted', crop: bed.crop, reason: 'soil dried out' };
  }

  bed.moisture = Math.max(0, bed.moisture - 0.55);
  bed.dryDays = 0;
  bed.wilted = false;
  let rate = 1 / crop.growDays;
  if (blocked) rate *= 0.5;          // out-of-season crops crawl
  if (hasFertilizer) rate *= 1.5;
  const before = bed.stage;
  bed.growth = Math.min(1, bed.growth + rate);
  bed.stage = bed.growth >= 1 ? 3 : Math.min(2, Math.floor(bed.growth * 4));
  if (bed.stage > before && bed.stage === 3) {
    return { kind: 'matured', crop: bed.crop, reason: blocked ? 'matured slowly (out of season)' : 'ready to pick' };
  }
  return null;
}

// Soil shade: wet soil is dark, dry soil pale and cracked — the player reads water at a glance.
export function soilShade(moisture, style) {
  if (moisture > 0.7) return style.soilWet;
  if (moisture > 0.35) return style.soil;
  return style.soilDry;
}
