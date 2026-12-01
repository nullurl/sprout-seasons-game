// Keyboard and pointer input. Held keys are not needed here: the garden is
// turn-based at heart, so every press is one discrete action. Arrow keys (or
// WASD) move the plot cursor, Enter works the selected tool on that plot, 1-4
// pick a tool, Z/X cycle the seed, Space or N ends the day, P pauses, M mutes.
// The mouse does the same by clicking: a plot, a tool button, a seed row (its
// Buy chip buys a seed), or the End Day button. One-shot presses are queued
// as bit flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice.

import { GARDEN, SIDEBAR } from './config.js';
import { sidebarRects } from './render.js';

export const ACTION_APPLY = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const TOOL_KEYS = { Digit1: 'hoe', Digit2: 'water', Digit3: 'harvest', Digit4: 'seeds' };

export function createInput(canvas, garden, handlers) {
  let actions = 0;
  let mouse = { x: -1, y: -1, inside: false };
  const state = garden.state;

  function plotFromPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 1280;
    const y = ((clientY - rect.top) / rect.height) * 720;
    const col = Math.floor((x - GARDEN.x) / (GARDEN.plotW + GARDEN.gapX));
    const row = Math.floor((y - GARDEN.y) / (GARDEN.plotH + GARDEN.gapY));
    if (col < 0 || col >= GARDEN.cols || row < 0 || row >= GARDEN.rows) return null;
    const px = GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX);
    const py = GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY);
    if (x < px || x > px + GARDEN.plotW || y < py || y > py + GARDEN.plotH) return null;
    return { col, row };
  }

  function pointInSidebar(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 1280;
    const y = ((clientY - rect.top) / rect.height) * 720;
    return { x, y };
  }

  function inRect(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const cursor = state.cursor;
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        cursor.col = Math.max(0, cursor.col - 1);
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        cursor.col = Math.min(GARDEN.cols - 1, cursor.col + 1);
        event.preventDefault();
        break;
      case 'ArrowUp':
      case 'KeyW':
        cursor.row = Math.max(0, cursor.row - 1);
        event.preventDefault();
        break;
      case 'ArrowDown':
      case 'KeyS':
        cursor.row = Math.min(GARDEN.rows - 1, cursor.row + 1);
        event.preventDefault();
        break;
      case 'Enter':
        actions |= ACTION_APPLY;
        event.preventDefault();
        break;
      case 'Space':
      case 'KeyN':
        actions |= ACTION_END_DAY;
        event.preventDefault();
        break;
      case 'KeyP':
      case 'Escape':
        actions |= ACTION_PAUSE;
        event.preventDefault();
        break;
      case 'KeyM':
        actions |= ACTION_MUTE;
        break;
      case 'KeyZ':
        handlers.cycleCrop(-1);
        break;
      case 'KeyX':
        handlers.cycleCrop(1);
        break;
      default:
        if (TOOL_KEYS[event.code]) {
          handlers.selectTool(TOOL_KEYS[event.code]);
          event.preventDefault();
        }
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
      inside: true,
    };
    const plot = plotFromPoint(event.clientX, event.clientY);
    if (plot) state.cursor = plot;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = pointInSidebar(event.clientX, event.clientY);
    const rects = sidebarRects();
    for (const tool of rects.tools) {
      if (inRect(p, tool.rect)) {
        handlers.selectTool(tool.id);
        return;
      }
    }
    for (const seed of rects.seeds) {
      if (seed.buy && inRect(p, seed.buy)) {
        handlers.buySeed(seed.id);
        return;
      }
      if (inRect(p, seed.rect)) {
        handlers.selectCrop(seed.id);
        return;
      }
    }
    if (inRect(p, rects.endDay)) {
      actions |= ACTION_END_DAY;
      return;
    }
    const plot = plotFromPoint(event.clientX, event.clientY);
    if (plot) {
      state.cursor = plot;
      actions |= ACTION_APPLY;
    }
  });

  return {
    mouse() {
      return mouse;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
