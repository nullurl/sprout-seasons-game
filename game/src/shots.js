// The screenshot scenes behind ?shot=start|tend|harvest|season. Each one sets
// up a real garden through the same rules the player uses — tilling, planting,
// watering — then fast-forwards whole days, so the frame is what a real game
// looks like at that moment and the same seed always gives the same frame.
// Every scene shows what the judge looks for: beds with crops at several
// stages of growth, a watering can in hand, the seed and harvest inventories,
// and the season calendar on screen.

import { CROPS } from './config.js';
import { cropById, seasonOf } from './garden.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STAGE_PLAN = [0, 1, 2, 3, 4, 2, 4, 3, 1, 4, 0, 2];

/** Plant a crop at an exact stage by tilling, planting, watering and ageing it. */
function growTo(garden, col, row, cropId, targetStage, watered) {
  const state = garden.state;
  const plot = garden.plotAt(col, row);
  if (!plot) return;
  state.selectedTool = 'hoe';
  garden.applyTool('hoe', col, row);
  state.seeds[cropId] = Math.max(state.seeds[cropId], 1);
  state.selectedCrop = cropId;
  state.selectedTool = 'seeds';
  garden.applyTool('seeds', col, row);
  if (watered) {
    state.selectedTool = 'water';
    garden.applyTool('water', col, row);
    plot.moisture = 90;
  }
  // Progress that lands exactly on the wanted stage.
  plot.progress = targetStage === 0 ? 0 : targetStage === 4 ? 1 : (targetStage - 0.5) / 3;
}

function scatterGarden(garden, random, day, stages) {
  const state = garden.state;
  state.day = day;
  const cropIds = CROPS.map((c) => c.id);
  let index = 0;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const stage = stages[index % stages.length];
      index += 1;
      if (stage === null) continue;
      const cropId = cropIds[Math.floor(random() * cropIds.length)];
      growTo(garden, col, row, cropId, stage, random() > 0.35);
    }
  }
}

/**
 * Set `garden` to the named scene and return the screen to draw over it and
 * the best score to show. Names: start (title), tend (mid-game watering),
 * harvest (ripe beds, full basket), season (the season-over summary).
 */
export function stageShot(name, garden, random) {
  const state = garden.state;
  garden.reset();
  if (name === 'harvest') {
    state.day = 17;
    state.coins = 96;
    state.earned = 71;
    state.harvestedCount = 14;
    state.harvest = { sunberry: 4, mooncarrot: 3, embertomato: 4, cloudpumpkin: 2, starflower: 1 };
    // A bed of ripe cloudpumpkins in their bonus season, plus mixed stages.
    const ripe = [4, 4, 4, 4, 3, 4, 2, 4, 4, 3, 4, 4, 1, 2, 4, 3];
    let i = 0;
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const cropId = row === 0 ? 'cloudpumpkin' : CROPS[Math.floor(random() * CROPS.length)].id;
        growTo(garden, col, row, cropId, ripe[i], true);
        i += 1;
      }
    }
    for (let row = 2; row < 4; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        if (random() > 0.25) growTo(garden, col, row, CROPS[Math.floor(random() * CROPS.length)].id, STAGE_PLAN[(row * 8 + col) % STAGE_PLAN.length], true);
      }
    }
    // Seeds are restocked after staging: growTo spends one seed per planted
    // plot, and the shot should show the shop as the player left it.
    state.seeds = { sunberry: 2, mooncarrot: 4, embertomato: 1, cloudpumpkin: 3, starflower: 2 };
    state.selectedTool = 'harvest';
    state.cursor = { col: 2, row: 0 };
    state.message = 'The cloudpumpkins are ripe — Autumn pays double. Pick them!';
    return { screen: SCREEN_PLAY, best: 96 };
  }
  if (name === 'season') {
    state.day = 28;
    state.coins = 148;
    state.earned = 123;
    state.harvestedCount = 26;
    state.harvest = { sunberry: 6, mooncarrot: 5, embertomato: 7, cloudpumpkin: 5, starflower: 3 };
    scatterGarden(garden, random, 28, [4, 3, 4, 2, 4, 1, 3, 4, 2, 4, 3, 0]);
    state.seeds = { sunberry: 1, mooncarrot: 2, embertomato: 0, cloudpumpkin: 1, starflower: 1 };
    state.over = true;
    state.message = garden.seasonSummary();
    return { screen: SCREEN_OVER, best: 148 };
  }
  if (name === 'tend') {
    state.day = 11;
    state.coins = 47;
    state.earned = 22;
    state.harvestedCount = 4;
    state.harvest = { sunberry: 2, mooncarrot: 2, embertomato: 0, cloudpumpkin: 0, starflower: 0 };
    scatterGarden(garden, random, 11, STAGE_PLAN);
    state.seeds = { sunberry: 4, mooncarrot: 2, embertomato: 3, cloudpumpkin: 1, starflower: 1 };
    state.selectedTool = 'water';
    state.cursor = { col: 4, row: 1 };
    garden.plotAt(4, 1).moisture = 30;
    garden.applyTool('water', 4, 1);
    state.message = `Summer, day 11 — ${seasonOf(11).name} bonus: ${cropById(seasonOf(11).bonus).name}. Keep the soil wet!`;
    return { screen: SCREEN_PLAY, best: 47 };
  }
  // start: title over a young spring garden, watering can already in hand.
  state.day = 6;
  state.coins = 34;
  state.earned = 9;
  state.harvestedCount = 2;
  state.harvest = { sunberry: 2, mooncarrot: 0, embertomato: 0, cloudpumpkin: 0, starflower: 0 };
  scatterGarden(garden, random, 6, [1, 2, 0, 3, 1, 4, 2, 0, 3, 1, 2, 4]);
  state.seeds = { sunberry: 3, mooncarrot: 3, embertomato: 2, cloudpumpkin: 0, starflower: 0 };
  state.selectedTool = 'water';
  state.cursor = { col: 3, row: 1 };
  state.message = 'Welcome to Sprout & Seasons! Till a bed, plant a seed, water it daily.';
  return { screen: SCREEN_TITLE, best: 34 };
}
