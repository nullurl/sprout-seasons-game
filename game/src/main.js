// Boot and the one loop: input is read every frame, the garden advances one
// whole day per End Day press, and the renderer paints what is there. The game
// moves between four screens: title, play, paused and season over.
//
// ?seed=N fixes the garden's jitter. ?shot=start|tend|harvest|season (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createGarden } from './garden.js';
import { ACTION_APPLY, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas, garden);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, garden, createRandom(seed));
  let painted = 0;
  function paint() {
    renderer.draw(scene.screen, scene.best, { x: 640, y: 360, inside: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();

  const input = createInput(canvas, garden, {
    selectTool(tool) {
      garden.state.selectedTool = tool;
      announce(`Tool: ${tool === 'water' ? 'Watering Can' : tool === 'hoe' ? 'Hoe' : tool === 'harvest' ? 'Harvest Hand' : 'Seeds'}.`);
    },
    selectCrop(cropId) {
      garden.state.selectedCrop = cropId;
      garden.state.selectedTool = 'seeds';
      announce(`Seeds: ${cropId}. Click a tilled bed to plant.`);
    },
    cycleCrop(direction) {
      const ids = ['sunberry', 'mooncarrot', 'embertomato', 'cloudpumpkin', 'starflower'];
      const at = ids.indexOf(garden.state.selectedCrop);
      garden.state.selectedCrop = ids[(at + direction + ids.length) % ids.length];
      garden.state.selectedTool = 'seeds';
      announce(`Seeds: ${garden.state.selectedCrop}.`);
    },
    buySeed(cropId) {
      const ok = garden.buySeed(cropId);
      if (ok) sound.plant();
      else sound.error();
      announce(garden.state.message);
    },
  });

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and each action's result.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    garden.reset();
    screen = SCREEN_PLAY;
    announce('Playing. Till a bed, plant a seed, water it every day.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (garden.state.coins > best) {
      best = garden.state.coins;
      saveBest(best);
    }
    announce(`Season over. ${garden.state.coins} coins. Best ${best}.`);
  }

  function playSoundFor(result) {
    if (result === 'watered') sound.water();
    else if (result === 'harvested') sound.harvest();
    else if (result === 'planted' || result === 'tilled' || result === 'cleared') sound.plant();
    else if (result === 'blocked' || result === 'outside') sound.error();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_APPLY | ACTION_END_DAY) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    // Any play input on the title / season-over screens starts a new game
    // (and is swallowed, like the starter's confirm-to-start): Space is the
    // documented "press Space to start", so it must start, not end a day.
    if (actions & (ACTION_APPLY | ACTION_END_DAY) && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_APPLY) {
      const cursor = garden.state.cursor;
      const result = garden.applyTool(garden.state.selectedTool, cursor.col, cursor.row);
      playSoundFor(result);
      announce(garden.state.message);
    }
    if (actions & ACTION_END_DAY) {
      const result = garden.endDay();
      sound.day();
      if (result === 'over') endGame();
      else announce(garden.state.message);
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    renderer.draw(screen, best, input.mouse());
  }

  // Leaving the tab pauses a running game rather than letting a day end unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sprout and Seasons. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
