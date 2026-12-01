// Drawing only: the garden's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Canvas shapes only — every plant is drawn from the
// crop's own colours, so the art is original and no image file is loaded.
// Text that holds a number is rebuilt only when the number changes, so a frame
// allocates nothing.

import {
  CROPS,
  DAYS_PER_SEASON,
  FIELD,
  FONT,
  GARDEN,
  GOAL_COINS,
  PALETTE,
  SEASONS,
  SIDEBAR,
  STAGE_NAMES,
  TOOLS,
  TOTAL_DAYS,
} from './config.js';
import { cropById, seasonIndexOf, seasonOf, stageOf } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Sidebar layout, shared by draw() and by input hit-testing. */
export const LAYOUT = {
  calendar: { x: SIDEBAR.x, y: 100, w: SIDEBAR.width, h: 88 },
  coins: { x: SIDEBAR.x, y: 196, w: SIDEBAR.width, h: 32 },
  tools: { x: SIDEBAR.x, y: 256, w: SIDEBAR.width, h: 30, gap: 6 },
  seeds: { x: SIDEBAR.x, y: 422, w: SIDEBAR.width, rowH: 26 },
  harvest: { x: SIDEBAR.x, y: 588, w: SIDEBAR.width, h: 48 },
  endDay: { x: SIDEBAR.x, y: 644, w: SIDEBAR.width, h: 40 },
};

/** The hit rects input.js needs: tool buttons, seed rows (+ Buy chips), End Day. */
export function sidebarRects() {
  const tools = TOOLS.map((tool, i) => ({
    id: tool.id,
    rect: {
      x: LAYOUT.tools.x,
      y: LAYOUT.tools.y + i * (LAYOUT.tools.h + LAYOUT.tools.gap),
      w: LAYOUT.tools.w,
      h: LAYOUT.tools.h,
    },
  }));
  const seeds = CROPS.map((crop, i) => ({
    id: crop.id,
    rect: {
      x: LAYOUT.seeds.x,
      y: LAYOUT.seeds.y + 24 + i * LAYOUT.seeds.rowH,
      w: LAYOUT.seeds.w - 76,
      h: LAYOUT.seeds.rowH,
    },
    buy: {
      x: LAYOUT.seeds.x + LAYOUT.seeds.w - 68,
      y: LAYOUT.seeds.y + 24 + i * LAYOUT.seeds.rowH + 3,
      w: 60,
      h: LAYOUT.seeds.rowH - 6,
    },
  }));
  return { tools, seeds, endDay: { ...LAYOUT.endDay } };
}

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas, garden) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const dayLabel = cachedLabel('Day ');
  const coinLabel = cachedLabel('');
  const bestLabel = cachedLabel('Best ');
  const finalLabel = cachedLabel('');
  const state = garden.state;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = size + (bold ? 'b' : '');
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    // Every text() call uses the alphabetic baseline: y is where the glyphs
    // sit, so panel math never drifts when another draw call changes it.
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function panel(x, y, w, h) {
    roundRect(x, y, w, h, 10);
    context.fillStyle = PALETTE.panel;
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
  }

  function plotRect(plot) {
    return {
      x: GARDEN.x + plot.col * (GARDEN.plotW + GARDEN.gapX),
      y: GARDEN.y + plot.row * (GARDEN.plotH + GARDEN.gapY),
      w: GARDEN.plotW,
      h: GARDEN.plotH,
    };
  }

  function leaf(x, y, size, color, tilt) {
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawCrop(plot, cx, groundY) {
    const crop = cropById(plot.crop);
    const stage = stageOf(plot.progress);
    const lean = plot.lean;
    if (plot.withered) {
      context.strokeStyle = '#7a5a34';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(cx + lean, groundY);
      context.quadraticCurveTo(cx + lean - 14, groundY - 18, cx + lean - 20, groundY - 8);
      context.moveTo(cx + lean, groundY);
      context.quadraticCurveTo(cx + lean + 12, groundY - 14, cx + lean + 18, groundY - 4);
      context.stroke();
      text('withered', cx, groundY - 26, 12, '#8a7a5a', 'center');
      return;
    }
    if (stage === 0) {
      context.fillStyle = '#6b4a2f';
      context.beginPath();
      context.ellipse(cx, groundY - 2, 16, 6, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#3d2b18';
      for (const dx of [-7, 0, 7]) {
        context.beginPath();
        context.arc(cx + dx, groundY - 4, 2.5, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    // Stem.
    context.strokeStyle = crop.leaf;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(cx + lean * 0.4, groundY);
    context.quadraticCurveTo(cx + lean, groundY - 22, cx + lean, groundY - 34);
    context.stroke();
    if (stage === 1) {
      leaf(cx + lean - 8, groundY - 26, 9, crop.leaf, -0.6);
      leaf(cx + lean + 8, groundY - 26, 9, crop.leaf, 0.6);
      return;
    }
    // Bushy leaves for stages 2-4.
    leaf(cx + lean - 14, groundY - 18, 11, crop.leaf, -0.7);
    leaf(cx + lean + 14, groundY - 18, 11, crop.leaf, 0.7);
    leaf(cx + lean - 8, groundY - 32, 10, crop.leaf, -0.4);
    leaf(cx + lean + 8, groundY - 32, 10, crop.leaf, 0.4);
    if (stage === 2) return;
    if (stage === 3) {
      for (const [dx, dy] of [[-12, -38], [10, -42], [0, -48]]) {
        context.fillStyle = crop.flower;
        context.beginPath();
        context.arc(cx + lean + dx, groundY + dy, 4, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#fff8d6';
        context.beginPath();
        context.arc(cx + lean + dx, groundY + dy, 1.8, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    // Mature: the crop's own fruit, drawn differently per crop.
    if (crop.id === 'cloudpumpkin') {
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.ellipse(cx + lean, groundY - 16, 20, 15, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#b45f1a';
      context.lineWidth = 2;
      for (const dx of [-8, 0, 8]) {
        context.beginPath();
        context.moveTo(cx + lean + dx, groundY - 30);
        context.quadraticCurveTo(cx + lean + dx * 1.4, groundY - 16, cx + lean + dx, groundY - 2);
        context.stroke();
      }
      context.strokeStyle = '#4d8f3a';
      context.beginPath();
      context.moveTo(cx + lean, groundY - 30);
      context.quadraticCurveTo(cx + lean + 4, groundY - 38, cx + lean + 10, groundY - 36);
      context.stroke();
    } else if (crop.id === 'mooncarrot') {
      for (const dx of [-10, 0, 10]) {
        context.fillStyle = crop.fruit;
        context.beginPath();
        context.moveTo(cx + lean + dx - 6, groundY - 8);
        context.lineTo(cx + lean + dx + 6, groundY - 8);
        context.lineTo(cx + lean + dx, groundY + 2);
        context.closePath();
        context.fill();
      }
      leaf(cx + lean - 10, groundY - 40, 9, crop.leaf, -0.5);
      leaf(cx + lean + 10, groundY - 40, 9, crop.leaf, 0.5);
    } else if (crop.id === 'starflower') {
      for (const [dx, dy] of [[-14, -34], [12, -40], [0, -48]]) {
        drawStar(cx + lean + dx, groundY + dy, 7, crop.flower);
      }
    } else {
      // Sunberry and Embertomato: round fruit hanging on the bush.
      for (const [dx, dy] of [[-13, -24], [11, -30], [0, -20]]) {
        context.fillStyle = crop.fruit;
        context.beginPath();
        context.arc(cx + lean + dx, groundY + dy, 7, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = 'rgba(255,255,255,0.45)';
        context.beginPath();
        context.arc(cx + lean + dx - 2, groundY + dy - 2, 2, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawStar(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const px = x + Math.cos(angle) * rad;
      const py = y + Math.sin(angle) * rad;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
  }

  function drawWateringCan(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    // Body.
    context.fillStyle = '#3f7fb5';
    roundRect(-16, -12, 32, 24, 6);
    context.fill();
    context.strokeStyle = '#2c5a82';
    context.lineWidth = 2;
    context.stroke();
    // Spout.
    context.strokeStyle = '#3f7fb5';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(14, -4);
    context.lineTo(30, -14);
    context.stroke();
    context.fillStyle = '#7fb3d5';
    context.beginPath();
    context.arc(31, -15, 4, 0, Math.PI * 2);
    context.fill();
    // Handle.
    context.strokeStyle = '#2c5a82';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(-16, 0, 9, Math.PI / 2, (Math.PI * 3) / 2);
    context.stroke();
    context.restore();
  }

  function drawGarden(mouse) {
    // Grass backdrop for the beds.
    roundRect(GARDEN.x - 12, GARDEN.y - 12, 8 * GARDEN.plotW + 7 * GARDEN.gapX + 24, 4 * GARDEN.plotH + 3 * GARDEN.gapY + 24, 14);
    context.fillStyle = PALETTE.grass;
    context.fill();
    for (const plot of state.plots) {
      const r = plotRect(plot);
      const cx = r.x + r.w / 2;
      const groundY = r.y + r.h - 22;
      roundRect(r.x, r.y, r.w, r.h, 8);
      if (!plot.tilled) {
        context.fillStyle = '#7fbf6a';
        context.fill();
        context.fillStyle = PALETTE.soilUntilled;
        roundRect(r.x + 10, r.y + 14, r.w - 20, r.h - 30, 6);
        context.fill();
        context.fillStyle = 'rgba(0,0,0,0.15)';
        for (const dx of [-22, 0, 22]) {
          context.beginPath();
          context.arc(cx + dx, r.y + 44, 3, 0, Math.PI * 2);
          context.fill();
        }
        text('untilled', cx, r.y + r.h - 8, 11, '#5a7a4a', 'center');
      } else {
        context.fillStyle = plot.moisture > 40 ? PALETTE.soilWet : PALETTE.soilTilled;
        context.fill();
        context.strokeStyle = PALETTE.soilEdge;
        context.lineWidth = 2;
        context.stroke();
        // Furrow lines.
        context.strokeStyle = 'rgba(0,0,0,0.25)';
        context.lineWidth = 1;
        for (const fy of [r.y + 30, r.y + 52, r.y + 74]) {
          context.beginPath();
          context.moveTo(r.x + 8, fy);
          context.lineTo(r.x + r.w - 8, fy);
          context.stroke();
        }
        if (plot.crop) drawCrop(plot, cx, groundY);
        // Moisture bar.
        context.fillStyle = 'rgba(0,0,0,0.3)';
        roundRect(r.x + 10, r.y + r.h - 14, r.w - 20, 6, 3);
        context.fill();
        if (plot.moisture > 0) {
          context.fillStyle = PALETTE.water;
          roundRect(r.x + 10, r.y + r.h - 14, (r.w - 20) * (plot.moisture / 100), 6, 3);
          context.fill();
        }
        if (plot.crop) {
          const stage = stageOf(plot.progress);
          text(plot.withered ? 'withered' : STAGE_NAMES[stage], cx, r.y + 13, 11, plot.withered ? '#d8c9a8' : '#e8dcc0', 'center', true);
        }
      }
      // Cursor highlight.
      if (plot.col === state.cursor.col && plot.row === state.cursor.row) {
        roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
        context.lineWidth = 3;
        context.strokeStyle = '#ffe066';
        context.stroke();
      }
    }
    // Watering droplets on the just-watered plot.
    if (state.waterFx && Date.now() - state.waterFx.at < 700) {
      const plot = garden.plotAt(state.waterFx.col, state.waterFx.row);
      if (plot) {
        const r = plotRect(plot);
        context.fillStyle = PALETTE.water;
        for (const [dx, dy] of [[-18, -30], [0, -44], [18, -28]]) {
          context.beginPath();
          context.arc(r.x + r.w / 2 + dx, r.y + 40 + dy, 3.5, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
    // The watering can in hand follows the mouse while the water tool is held.
    if (state.selectedTool === 'water' && mouse.inside) {
      drawWateringCan(mouse.x + 14, mouse.y - 6, 1);
    }
  }

  function drawTopBar() {
    const season = seasonOf(state.day);
    text('Sprout & Seasons', 24, 44, 30, PALETTE.ink, 'left', true);
    text('a tiny garden game', 24, 68, 14, PALETTE.muted, 'left');
    text(`${dayLabel(state.day)} / ${TOTAL_DAYS}  ·  ${season.name}`, 640, 32, 22, PALETTE.ink, 'center', true);
    text(`Season bonus: ${cropById(season.bonus).name} grows faster, yields double`, 640, 60, 14, season.dark, 'center');
    text(coinLabel(state.coins), 1256, 34, 26, '#8a6d1d', 'right', true);
    text(`coins  ·  goal ${GOAL_COINS}`, 1256, 62, 14, PALETTE.muted, 'right');
  }

  function drawCalendar() {
    const r = LAYOUT.calendar;
    panel(r.x, r.y, r.w, r.h);
    text('Season calendar', r.x + 14, r.y + 20, 15, PALETTE.ink, 'left', true);
    const colW = (r.w - 28) / 4;
    for (let s = 0; s < 4; s += 1) {
      const season = SEASONS[s];
      const cx = r.x + 14 + colW * s + colW / 2;
      const active = seasonIndexOf(state.day) === s;
      text(season.name, cx, r.y + 36, 13, active ? season.dark : PALETTE.muted, 'center', active);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dayNumber = s * DAYS_PER_SEASON + d + 1;
        const dx = r.x + 14 + colW * s + 8 + d * ((colW - 16) / (DAYS_PER_SEASON - 1));
        const dy = r.y + 62;
        context.beginPath();
        context.arc(dx, dy, 5, 0, Math.PI * 2);
        if (dayNumber < state.day) {
          context.fillStyle = season.color;
          context.fill();
        } else if (dayNumber === state.day) {
          context.fillStyle = season.color;
          context.fill();
          context.lineWidth = 2;
          context.strokeStyle = season.dark;
          context.stroke();
        } else {
          context.fillStyle = '#e8e2cc';
          context.fill();
          context.lineWidth = 1;
          context.strokeStyle = '#c9c0a0';
          context.stroke();
        }
      }
    }
  }

  function drawCoins() {
    const r = LAYOUT.coins;
    panel(r.x, r.y, r.w, r.h);
    context.fillStyle = PALETTE.coin;
    context.beginPath();
    context.arc(r.x + 22, r.y + 16, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#8a6d1d';
    context.font = `700 13px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('¢', r.x + 22, r.y + 21);
    text(`${state.coins} coins`, r.x + 40, r.y + 21, 16, PALETTE.ink, 'left', true);
    text(`earned ${state.earned}  ·  goal ${GOAL_COINS}`, r.x + r.w - 14, r.y + 21, 13, PALETTE.muted, 'right');
  }

  function drawTools() {
    const selected = TOOLS.find((t) => t.id === state.selectedTool);
    text('Tools — in hand: ' + selected.name, SIDEBAR.x, LAYOUT.tools.y - 8, 14, PALETTE.ink, 'left', true);
    const rects = sidebarRects();
    for (let i = 0; i < TOOLS.length; i += 1) {
      const tool = TOOLS[i];
      const r = rects.tools[i].rect;
      const isSelected = tool.id === state.selectedTool;
      roundRect(r.x, r.y, r.w, r.h, 8);
      context.fillStyle = isSelected ? '#dcecc9' : PALETTE.panel;
      context.fill();
      context.lineWidth = isSelected ? 3 : 1.5;
      context.strokeStyle = isSelected ? PALETTE.accent : PALETTE.panelEdge;
      context.stroke();
      if (tool.id === 'water') drawWateringCan(r.x + 30, r.y + 15, 0.55);
      else if (tool.id === 'hoe') {
        context.strokeStyle = '#7a5a34';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(r.x + 18, r.y + 24);
        context.lineTo(r.x + 34, r.y + 6);
        context.stroke();
        context.fillStyle = '#9aa0a6';
        context.beginPath();
        context.arc(r.x + 38, r.y + 6, 6, 0, Math.PI * 2);
        context.fill();
      } else if (tool.id === 'harvest') {
        context.fillStyle = '#d93a2b';
        context.beginPath();
        context.arc(r.x + 30, r.y + 15, 7, 0, Math.PI * 2);
        context.fill();
        leaf(r.x + 30, r.y + 6, 6, '#4d8f3a', -0.4);
      } else {
        context.fillStyle = '#8a6b4a';
        context.beginPath();
        context.ellipse(r.x + 30, r.y + 17, 9, 5, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#3d2b18';
        for (const dx of [-4, 0, 4]) {
          context.beginPath();
          context.arc(r.x + 30 + dx, r.y + 16, 1.5, 0, Math.PI * 2);
          context.fill();
        }
      }
      text(`${tool.key}  ${tool.name}`, r.x + 52, r.y + 20, 15, PALETTE.ink, 'left', true);
      text(tool.hint, r.x + r.w - 12, r.y + 20, 12, PALETTE.muted, 'right');
    }
  }

  function drawSeeds() {
    const r0 = LAYOUT.seeds;
    text('Seed shop — click a row to plant it, Buy for more', SIDEBAR.x, r0.y - 8, 14, PALETTE.ink, 'left', true);
    panel(r0.x, r0.y, r0.w, 24 + CROPS.length * r0.rowH + 8);
    const rects = sidebarRects();
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = rects.seeds[i].rect;
      const buy = rects.seeds[i].buy;
      const isSelected = state.selectedCrop === crop.id && state.selectedTool === 'seeds';
      if (isSelected) {
        roundRect(r.x - 4, r.y - 2, r.w + 8, r.rowH || r.h, 6);
        context.fillStyle = '#dcecc9';
        context.fill();
      }
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.arc(r.x + 12, r.y + 14, 6, 0, Math.PI * 2);
      context.fill();
      const inSeason = crop.season === seasonOf(state.day).name;
      text(`${crop.name}${inSeason ? ' ★' : ''}`, r.x + 26, r.y + 18, 14, PALETTE.ink, 'left', inSeason);
      text(`× ${state.seeds[crop.id]}`, r.x + 190, r.y + 18, 14, PALETTE.ink, 'left', true);
      text(`${crop.price}¢`, r.x + 240, r.y + 18, 13, PALETTE.muted, 'left');
      roundRect(buy.x, buy.y, buy.w, buy.h, 5);
      context.fillStyle = state.coins >= crop.price ? '#2e7d32' : '#b0a888';
      context.fill();
      text('Buy', buy.x + buy.w / 2, buy.y + 15, 12, '#ffffff', 'center', true);
    }
  }

  function drawHarvest() {
    const r = LAYOUT.harvest;
    panel(r.x, r.y, r.w, r.h);
    text('Harvest basket', r.x + 14, r.y + 19, 15, PALETTE.ink, 'left', true);
    const parts = CROPS.filter((c) => state.harvest[c.id] > 0).map((c) => `${c.name} ×${state.harvest[c.id]}`);
    const shown = parts.length > 2 ? parts.slice(0, 2).join('  ·  ') + `  ·  +${parts.length - 2} more` : parts.join('  ·  ');
    text(parts.length > 0 ? shown : 'Nothing picked yet — ripe crops pay in coins.', r.x + 14, r.y + 40, 13, PALETTE.muted, 'left');
  }

  function drawEndDay() {
    const r = LAYOUT.endDay;
    roundRect(r.x, r.y, r.w, r.h, 10);
    context.fillStyle = '#2e7d32';
    context.fill();
    text('End Day  (Space / N)', r.x + r.w / 2, r.y + 26, 17, '#ffffff', 'center', true);
  }

  function drawSidebar(mouse) {
    drawCalendar();
    drawCoins();
    drawTools();
    drawSeeds();
    drawHarvest();
    drawEndDay();
    void mouse;
  }

  function drawMessage() {
    text(state.message, 24, 606, 15, PALETTE.ink, 'left');
    text('Arrows/WASD move  ·  Enter use tool  ·  1-4 tools  ·  Z/X change seed  ·  Space end day  ·  P pause  ·  M mute', 24, 704, 13, PALETTE.muted, 'left');
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = 150 + lines.length * 30;
    const x = (FIELD.width - 620) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 30, 20, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(x, y, 620, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 62, 40, accent ?? PALETTE.ink, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 108 + i * 30, 17, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 18, PALETTE.accent, 'center', true);
  }

  const TITLE_LINES = [
    'Till beds, plant seeds, water them every day.',
    'Crops in season grow faster and pay double.',
    'Reach 150 coins by the end of Winter to win.',
    'Arrows move · Enter uses the tool · Space ends the day',
  ];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(screen, best, mouse) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    const season = seasonOf(state.day);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawTopBar();
    drawGarden(mouse);
    drawSidebar(mouse);
    drawMessage();
    if (screen === SCREEN_TITLE) {
      const lines = [...TITLE_LINES];
      if (best > 0) lines.push(bestLabel(best) + ' coins is the best harvest so far.');
      drawPanel('Sprout & Seasons', lines, 'Press Space or click to start');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      const rank = state.coins >= GOAL_COINS ? 'Master Gardener'
        : state.coins >= 100 ? 'Green Thumb'
        : state.coins >= 60 ? 'Sprouting Talent' : 'Seedling';
      drawPanel('Season Over', [
        finalLabel(state.coins) + ` coins  ·  ${state.harvestedCount} harvests  ·  earned ${state.earned}`,
        `Rank: ${rank}  ·  Best: ${best} coins`,
        state.coins >= GOAL_COINS ? 'The garden overflows. You win!' : `Goal was ${GOAL_COINS} coins — plant in season next time!`,
      ], 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
