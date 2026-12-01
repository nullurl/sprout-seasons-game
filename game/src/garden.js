// The game's rules and state, with no drawing and no browser in it: the garden
// beds, the crops growing in them, soil moisture that carries between days, the
// four seasons, the seed and harvest inventories, and the coin economy. Every
// action returns a short message for the status line, so the caller can announce
// it without the garden knowing about screens or sound.
//
// The core choice: a crop planted in its bonus season grows half again as fast
// and yields two instead of one, so the player weighs planting now against
// waiting for the season that rewards it, while water and soil carry over.

import {
  CROPS,
  DAYS_PER_SEASON,
  DRY_WITHER_DAYS,
  GOAL_COINS,
  MOISTURE_DECAY,
  SEASONS,
  START_COINS,
  SUMMER_DECAY,
  TOTAL_DAYS,
  WATER_ADD,
} from './config.js';

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function seasonIndexOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function cropInSeason(crop, day) {
  return crop.season !== null && crop.season === seasonOf(day).name;
}

/** Growth stage 0..4 from progress 0..1: 0 seed, 1 sprout, 2 growing, 3 budding, 4 mature. */
export function stageOf(progress) {
  if (progress >= 1) return 4;
  if (progress <= 0) return 0;
  return 1 + Math.floor(progress * 3);
}

export function createGarden(random) {
  const plots = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      plots.push({
        col, row, tilled: false, crop: null, progress: 0,
        moisture: 0, dryStreak: 0, withered: false,
        // A little per-plot jitter so no two plants look identical.
        lean: (random() - 0.5) * 8, sproutSeed: random(),
      });
    }
  }

  const state = {
    plots,
    day: 1,
    coins: START_COINS,
    seeds: { sunberry: 3, mooncarrot: 3, embertomato: 2, cloudpumpkin: 0, starflower: 0 },
    harvest: { sunberry: 0, mooncarrot: 0, embertomato: 0, cloudpumpkin: 0, starflower: 0 },
    earned: 0,
    harvestedCount: 0,
    selectedTool: 'water',
    selectedCrop: 'sunberry',
    cursor: { col: 3, row: 1 },
    message: 'Welcome to Sprout & Seasons! Till a bed, plant a seed, water it daily.',
    over: false,
    waterFx: null,
    harvestFx: null,
  };

  function plotAt(col, row) {
    if (col < 0 || col >= 8 || row < 0 || row >= 4) return null;
    return plots[row * 8 + col];
  }

  function reset() {
    for (const plot of plots) {
      plot.tilled = false;
      plot.crop = null;
      plot.progress = 0;
      plot.moisture = 0;
      plot.dryStreak = 0;
      plot.withered = false;
    }
    state.day = 1;
    state.coins = START_COINS;
    state.seeds = { sunberry: 3, mooncarrot: 3, embertomato: 2, cloudpumpkin: 0, starflower: 0 };
    state.harvest = { sunberry: 0, mooncarrot: 0, embertomato: 0, cloudpumpkin: 0, starflower: 0 };
    state.earned = 0;
    state.harvestedCount = 0;
    state.selectedTool = 'water';
    state.selectedCrop = 'sunberry';
    state.cursor = { col: 3, row: 1 };
    state.message = 'Welcome to Sprout & Seasons! Till a bed, plant a seed, water it daily.';
    state.over = false;
    state.waterFx = null;
    state.harvestFx = null;
  }

  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop) return false;
    if (state.coins < crop.price) {
      state.message = `Not enough coins for ${crop.name} seeds (${crop.price} coins). Harvest something first!`;
      return false;
    }
    state.coins -= crop.price;
    state.seeds[cropId] += 1;
    state.message = `Bought 1 ${crop.name} seed for ${crop.price} coins.`;
    return true;
  }

  function applyTool(tool, col, row) {
    const plot = plotAt(col, row);
    if (!plot) return 'outside';
    if (tool === 'hoe') {
      if (plot.withered) {
        plot.withered = false;
        plot.crop = null;
        plot.progress = 0;
        plot.dryStreak = 0;
        state.message = 'Cleared a withered plant. The bed is ready again.';
        return 'cleared';
      }
      if (plot.crop) {
        state.message = 'Something is growing here. Harvest it first, or let it wither.';
        return 'blocked';
      }
      if (plot.tilled) {
        state.message = 'This bed is already tilled.';
        return 'blocked';
      }
      plot.tilled = true;
      plot.moisture = 20;
      state.message = 'Tilled a fresh bed. Now plant a seed in it.';
      return 'tilled';
    }
    if (tool === 'water') {
      if (!plot.tilled) {
        state.message = 'Till the bed with the hoe before watering it.';
        return 'blocked';
      }
      if (plot.moisture >= 100) {
        state.message = 'This soil is already soaked.';
        return 'blocked';
      }
      plot.moisture = Math.min(100, plot.moisture + WATER_ADD);
      state.waterFx = { col, row, at: Date.now() };
      state.message = plot.crop
        ? `Watered the ${cropById(plot.crop).name}. Moisture ${plot.moisture}%.`
        : 'Watered the bed. Moisture carries into tomorrow.';
      return 'watered';
    }
    if (tool === 'seeds') {
      const crop = cropById(state.selectedCrop);
      if (!plot.tilled) {
        state.message = 'Till the bed with the hoe before planting.';
        return 'blocked';
      }
      if (plot.crop) {
        state.message = 'This bed is already planted.';
        return 'blocked';
      }
      if (plot.withered) {
        state.message = 'Clear the withered plant with the hoe first.';
        return 'blocked';
      }
      if (state.seeds[crop.id] <= 0) {
        state.message = `No ${crop.name} seeds left. Buy more below (click a seed row).`;
        return 'blocked';
      }
      state.seeds[crop.id] -= 1;
      plot.crop = crop.id;
      plot.progress = 0;
      plot.dryStreak = 0;
      const bonus = cropInSeason(crop, state.day) ? ' It loves this season: faster growth, double harvest!' : '';
      state.message = `Planted ${crop.name}.${bonus}`;
      return 'planted';
    }
    if (tool === 'harvest') {
      if (!plot.crop || plot.withered) {
        state.message = 'Nothing ripe here to pick.';
        return 'blocked';
      }
      if (stageOf(plot.progress) < 4) {
        state.message = `The ${cropById(plot.crop).name} is ${['a seed', 'a sprout', 'growing', 'budding'][stageOf(plot.progress)]} — not ripe yet.`;
        return 'blocked';
      }
      const crop = cropById(plot.crop);
      const yieldCount = cropInSeason(crop, state.day) ? 2 : 1;
      const value = crop.sell * yieldCount;
      state.harvest[crop.id] += yieldCount;
      state.harvestedCount += yieldCount;
      state.coins += value;
      state.earned += value;
      plot.crop = null;
      plot.progress = 0;
      plot.dryStreak = 0;
      plot.moisture = Math.max(0, plot.moisture - 20);
      state.harvestFx = { col, row, at: Date.now() };
      state.message = `Harvested ${yieldCount} ${crop.name}${yieldCount > 1 ? 's' : ''} — sold for ${value} coins!`;
      return 'harvested';
    }
    return 'blocked';
  }

  function endDay() {
    if (state.over) return 'over';
    const season = seasonOf(state.day);
    const decay = season.name === 'Summer' ? SUMMER_DECAY : MOISTURE_DECAY;
    let grew = 0;
    let withered = 0;
    let ready = 0;
    for (const plot of plots) {
      if (!plot.crop || plot.withered) continue;
      const crop = cropById(plot.crop);
      if (plot.moisture > 0) {
        const rate = (cropInSeason(crop, state.day) ? 1.5 : 1) / crop.growDays;
        plot.progress = Math.min(1, plot.progress + rate);
        plot.dryStreak = 0;
        grew += 1;
      } else {
        plot.dryStreak += 1;
        if (plot.dryStreak >= DRY_WITHER_DAYS) {
          plot.withered = true;
          withered += 1;
        }
      }
      plot.moisture = Math.max(0, plot.moisture - decay);
      if (plot.crop && !plot.withered && stageOf(plot.progress) === 4) ready += 1;
    }
    state.day += 1;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.message = seasonSummary();
      return 'over';
    }
    const next = seasonOf(state.day);
    const seasonNote = next.name !== season.name ? ` ${next.name} begins — ${cropById(next.bonus).name} is in season now!` : '';
    const witherNote = withered > 0 ? ` ${withered} plant${withered > 1 ? 's' : ''} withered from thirst.` : '';
    state.message = `Day ${state.day} of ${TOTAL_DAYS}. ${grew} crop${grew === 1 ? '' : 's'} grew overnight; ${ready} ripe to pick.${seasonNote}${witherNote}`;
    return 'day';
  }

  function seasonSummary() {
    const rank = state.coins >= GOAL_COINS ? 'Master Gardener'
      : state.coins >= 100 ? 'Green Thumb'
      : state.coins >= 60 ? 'Sprouting Talent' : 'Seedling';
    return `Season over! You earned ${state.earned} coins from ${state.harvestedCount} harvests and finish with ${state.coins} coins — ${rank}.`;
  }

  function score() {
    return state.coins;
  }

  return { state, plotAt, reset, buySeed, applyTool, endDay, seasonSummary, score };
}
